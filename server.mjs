import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
const publicRoot = resolve(root, 'public');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp'
};
const knownViews = new Set(['/', '/approvals', '/team', '/campaigns', '/crm', '/field']);

async function sendFile(res, filename, contentType) {
  const body = await readFile(filename);
  res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
  res.end(body);
}

const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end('Method not allowed');
  }
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (extname(pathname)) {
    const publicFile = resolve(publicRoot, `.${pathname}`);
    const rootFile = resolve(root, `.${pathname}`);
    if (!publicFile.startsWith(publicRoot + sep) || !rootFile.startsWith(root + sep)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    for (const file of [publicFile, rootFile]) {
      try {
        const info = await stat(file);
        if (info.isFile()) return await sendFile(res, file, mime[extname(file)] || 'application/octet-stream');
      } catch {}
    }
    res.writeHead(404);
    return res.end('Not found');
  }
  if (knownViews.has(pathname)) return sendFile(res, resolve(root, 'index.html'), mime['.html']);
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

const port = Number(process.env.PORT || 3000);
server.listen(port, '0.0.0.0', () => console.log(`Vescio Growth OS static preview ready on ${port}`));
