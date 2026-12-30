import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { basename, extname, posix, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
const publicRoot = resolve(root, 'public');
const jsRoot = resolve(root, 'js');

const MAX_BODY_BYTES = 256 * 1024;
const GEMINI_TIMEOUT_MS = 45_000;
const MODEL_NAME_PATTERN = /^[a-zA-Z0-9._-]{2,80}$/;

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

const knownViews = new Set(['/', '/approvals', '/team', '/campaigns', '/crm', '/field']);
const rootAllowlist = new Set(['/index.html', '/styles.css', '/app.js']);
const blockedRootFiles = new Set([
  '/server.mjs',
  '/package.json',
  '/package-lock.json',
  '/app.config.ts',
  '/metadata.json'
]);

function isBlockedPath(pathname) {
  const lower = pathname.toLowerCase();
  const segments = lower.split('/').filter(Boolean);
  if (segments.some((seg) => seg === '..' || seg === '.' || seg.startsWith('.env') || seg.startsWith('.git'))) {
    return true;
  }
  if (blockedRootFiles.has(lower)) return true;
  if (lower.endsWith('.md') || lower.endsWith('.mjs') || lower.endsWith('.ts') || lower.endsWith('.rules')) {
    return true;
  }
  const base = basename(lower);
  if (base.startsWith('.env')) return true;
  return false;
}

function resolveAllowedFile(pathname) {
  if (pathname.includes('\0') || pathname.includes('\\')) return { status: 403 };
  const cleanPath = posix.normalize(pathname);
  if (!cleanPath.startsWith('/') || cleanPath.includes('..')) return { status: 403 };
  if (isBlockedPath(cleanPath)) return { status: 403 };

  if (rootAllowlist.has(cleanPath)) {
    const file = resolve(root, `.${cleanPath}`);
    if (file.startsWith(root + sep)) return { status: 200, file };
    return { status: 403 };
  }

  if (cleanPath.startsWith('/js/')) {
    if (extname(cleanPath) !== '.js') return { status: 403 };
    const rel = cleanPath.slice('/js/'.length);
    const file = resolve(jsRoot, rel);
    if (file.startsWith(jsRoot + sep)) return { status: 200, file };
    return { status: 403 };
  }

  if (cleanPath.startsWith('/public/')) {
    const rel = cleanPath.slice('/public/'.length);
    const file = resolve(publicRoot, rel);
    if (file.startsWith(publicRoot + sep)) return { status: 200, file };
    return { status: 403 };
  }

  if (cleanPath.startsWith('/assets/') || cleanPath === '/manus-routes.json') {
    const file = resolve(publicRoot, `.${cleanPath}`);
    if (file.startsWith(publicRoot + sep)) return { status: 200, file };
    return { status: 403 };
  }

  return { status: 404 };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BODY_BYTES) {
      const err = new Error('Request payload exceeds maximum allowed size.');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) {
    const err = new Error('Request body is required.');
    err.statusCode = 400;
    throw err;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      const err = new Error('Request body must be a JSON object.');
      err.statusCode = 400;
      throw err;
    }
    return parsed;
  } catch (err) {
    if (err.statusCode) throw err;
    const parseErr = new Error('Invalid JSON in request body.');
    parseErr.statusCode = 400;
    throw parseErr;
  }
}

function extractJsonText(candidateText) {
  const trimmed = String(candidateText || '').trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

async function handleAiRun(req, res) {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return sendJson(res, 400, {
      error: 'GEMINI_API_KEY is not configured in environment variables.'
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, err.statusCode || 400, { error: err.message });
  }

  const systemInstruction = typeof body.systemInstruction === 'string' ? body.systemInstruction.trim() : '';
  const userPrompt = typeof body.userPrompt === 'string' ? body.userPrompt.trim() : '';
  const responseSchema = body.responseSchema;
  const rawTemp = body.temperature;

  if (!userPrompt) {
    return sendJson(res, 400, { error: 'userPrompt is required.' });
  }
  if (systemInstruction.length > 32_000 || userPrompt.length > 32_000) {
    return sendJson(res, 400, { error: 'Prompt payload exceeds character limits.' });
  }
  if (!responseSchema || typeof responseSchema !== 'object' || Array.isArray(responseSchema)) {
    return sendJson(res, 400, { error: 'responseSchema must be a valid JSON schema object.' });
  }

  const temperature =
    typeof rawTemp === 'number' && Number.isFinite(rawTemp)
      ? Math.min(Math.max(rawTemp, 0), 1.5)
      : 0.4;

  const configuredModel = String(process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const model = MODEL_NAME_PATTERN.test(configuredModel) ? configuredModel : 'gemini-2.5-flash';

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }]
      }
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema,
      temperature
    }
  };

  if (systemInstruction) {
    payload.systemInstruction = {
      parts: [{ text: systemInstruction }]
    };
  }

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
        'User-Agent': 'aistudio-build'
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS)
    });

    const responseText = await upstream.text();
    let upstreamJson = null;
    try {
      upstreamJson = JSON.parse(responseText);
    } catch {
      upstreamJson = null;
    }

    if (!upstream.ok) {
      const upstreamMsg =
        upstreamJson?.error?.message || `Gemini API returned HTTP ${upstream.status}.`;
      const status = upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502;
      return sendJson(res, status, { error: upstreamMsg });
    }

    const parts = upstreamJson?.candidates?.[0]?.content?.parts || [];
    const textOutput = parts
      .map((p) => (typeof p?.text === 'string' ? p.text : ''))
      .join('')
      .trim();

    if (!textOutput) {
      const finishReason = upstreamJson?.candidates?.[0]?.finishReason || 'EMPTY_RESPONSE';
      return sendJson(res, 502, {
        error: `Gemini returned no structured output (${finishReason}).`
      });
    }

    try {
      const parsedData = JSON.parse(extractJsonText(textOutput));
      return sendJson(res, 200, {
        ok: true,
        model,
        data: parsedData
      });
    } catch {
      return sendJson(res, 502, {
        error: 'Gemini returned malformed JSON that did not match the requested schema.'
      });
    }
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      return sendJson(res, 504, {
        error: 'Gemini request timed out after 45 seconds. Please try again.'
      });
    }
    console.error('Gemini proxy error:', err instanceof Error ? err.message : err);
    return sendJson(res, 502, {
      error: 'Unable to reach the Gemini API. Check network connectivity and try again.'
    });
  }
}

async function sendFile(req, res, filename, contentType) {
  const body = await readFile(filename);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

const server = createServer(async (req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad request');
  }

  if (pathname === '/api/ai/run') {
    if (req.method !== 'POST') {
      res.writeHead(405, { Allow: 'POST', 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: 'Method not allowed. Use POST.' }));
    }
    return handleAiRun(req, res);
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end('Method not allowed');
  }

  const normalizedRoute = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (knownViews.has(normalizedRoute)) {
    return sendFile(req, res, resolve(root, 'index.html'), mime['.html']);
  }

  const match = resolveAllowedFile(pathname);
  if (match.status === 403) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }
  if (match.status === 200 && match.file) {
    try {
      const info = await stat(match.file);
      if (info.isFile()) {
        return await sendFile(req, res, match.file, mime[extname(match.file)] || 'application/octet-stream');
      }
    } catch {}
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

const port = Number(process.env.PORT || 3000);
server.listen(port, '0.0.0.0', () => console.log(`Vescio Growth OS server ready on ${port}`));
