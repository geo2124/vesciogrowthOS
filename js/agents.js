import { PIPELINE_STAGES } from './seed.js';
import {
  getStoreState,
  submitAgentProposal,
  saveLeadProposal,
  saveLeadOutreachDraft,
  saveLeadBattlecard,
  computePerformanceAnalytics
} from './store.js';

function getAgentProfile(agentIdOrName) {
  const { aiEmployees } = getStoreState();
  const target = aiEmployees.find(
    (e) =>
      e.id === agentIdOrName ||
      String(e.name || '').toLowerCase() === String(agentIdOrName || '').toLowerCase()
  );
  if (!target) {
    throw new Error(`AI employee "${agentIdOrName}" was not found in the roster.`);
  }
  if (target.status === 'PAUSED') {
    throw new Error(`${target.name} is currently PAUSED in the AI Department Roster. Set status to ACTIVE to run this workflow.`);
  }
  return target;
}

function getBrandBrain(brandName) {
  const { brands } = getStoreState();
  const target = brands.find(
    (b) => String(b.name || '').toLowerCase() === String(brandName || '').toLowerCase()
  );
  return target || brands[0];
}

function buildSystemInstruction(agent, brand) {
  return [
    `You are ${agent.name}, operating inside Vescio Growth OS (human-led, AI-operated marketing and sales operations).`,
    '',
    '=== FUNCTIONAL IDENTITY (STRICTLY FOLLOW) ===',
    `Role: ${agent.role}`,
    `Core Mandate: ${agent.mandate}`,
    `Core KPI: ${agent.kpi}`,
    `Decision Bias: ${agent.bias}`,
    `System Permissions: ${(agent.permissions || []).join(', ')}`,
    '',
    '=== ACTIVE BRAND BRAIN ===',
    `Brand: ${brand.name} (${brand.tagline || ''})`,
    `Description: ${brand.description}`,
    `Products: ${(brand.products || []).join('; ')}`,
    `Target ICP: ${brand.icp}`,
    `Tone of Voice: ${brand.tone}`,
    `Pricing Tiers: ${(brand.pricingTiers || []).join(', ')}`,
    '',
    '=== OPERATING GUARDRAILS ===',
    '- Output strictly valid JSON conforming to the provided responseSchema. Do not include markdown fences or commentary.',
    '- Be concrete, commercially realistic, concise, and tailored to the active Brand Brain and MENA/Gulf B2B or sports federation context.',
    '- Never fabricate real-world sends or claim an action is already published; all outbound work respects human-in-the-loop review.'
  ].join('\n');
}

async function runGeminiProxy({ systemInstruction, userPrompt, responseSchema, temperature = 0.4 }) {
  const response = await fetch('/api/ai/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction,
      userPrompt,
      responseSchema,
      temperature
    })
  });

  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    throw new Error(body?.error || `AI request failed with status ${response.status}.`);
  }

  if (!body || body.data === undefined || body.data === null) {
    throw new Error('AI service returned an empty payload.');
  }

  return body.data;
}

// ============================================================================
// WORKFLOW A: ELENA VANCE (CMO) — Weekly Sprint Planner
// ============================================================================

const ELENA_SPRINT_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Concise executive sprint title (5-10 words).' },
    objective: { type: 'string', description: 'Measurable commercial objective for the sprint.' },
    summary: { type: 'string', description: '2-3 sentence executive summary of the sprint approach.' },
    budget: { type: 'string', description: 'Estimated sprint budget string, e.g. "$6,500" or "No paid spend".' },
    channels: {
      type: 'array',
      items: { type: 'string' },
      description: 'Target channels (e.g. LinkedIn, Email, WhatsApp, Instagram).'
    },
    deliverables: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 6 concrete sprint deliverables.'
    },
    rationale: { type: 'string', description: 'Strategic rationale explaining why this sprint will move the KPI.' },
    tasks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          ownerAgent: {
            type: 'string',
            description: 'Assigned AI employee name (Elena Vance, Tariq Haddad, Maya Lin, Nadia Mansour, Ziad, or David Park).'
          },
          title: { type: 'string', description: 'Actionable task description.' },
          channel: { type: 'string', description: 'Channel or function (LinkedIn, Instagram, WhatsApp, Email, CRM).' },
          dueDay: { type: 'string', enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] }
        },
        required: ['ownerAgent', 'title', 'channel', 'dueDay']
      },
      description: '4 to 6 delegated tasks across the AI marketing team for Mon-Fri.'
    }
  },
  required: ['title', 'objective', 'summary', 'budget', 'channels', 'deliverables', 'rationale', 'tasks']
};

export async function runElenaSprintPlanner({
  brandName,
  goal,
  budget = '',
  focusProduct = '',
  context = '',
  actor = 'Georges Khoury'
}) {
  const agent = getAgentProfile('ai-elena-vance');
  const brand = getBrandBrain(brandName);
  const { aiEmployees } = getStoreState();
  const rosterSummary = aiEmployees
    .map((e) => `${e.name} (${e.role}) [${e.status || 'ACTIVE'}]`)
    .join('; ');

  const systemInstruction = buildSystemInstruction(agent, brand);
  const userPrompt = [
    `Plan a high-impact weekly marketing & demand sprint for ${brand.name}.`,
    `Strategic Goal / Objective: ${goal}`,
    focusProduct ? `Focus Product: ${focusProduct}` : `Focus Product: Select best fit from ${brand.products.join(', ')}`,
    budget ? `Target Budget Guardrail: ${budget}` : 'Target Budget Guardrail: Recommend a realistic lean B2B sprint budget.',
    context ? `Additional CEO Context: ${context}` : '',
    `Available AI Team Roster for task delegation: ${rosterSummary}`,
    'Return a crisp executive sprint proposal with 4-6 delegated tasks distributed across Mon-Fri.'
  ]
    .filter(Boolean)
    .join('\n');

  const data = await runGeminiProxy({
    systemInstruction,
    userPrompt,
    responseSchema: ELENA_SPRINT_SCHEMA,
    temperature: 0.45
  });

  const saved = await submitAgentProposal(
    {
      brand: brand.name,
      type: 'Weekly sprint',
      agent: agent.name,
      initials: agent.initials,
      tone: agent.tone,
      title: data.title,
      objective: data.objective,
      summary: data.summary,
      budget: data.budget || budget || 'TBD',
      channels: data.channels,
      deliverables: data.deliverables,
      rationale: data.rationale,
      tasks: data.tasks
    },
    { actor }
  );

  return saved;
}

// ============================================================================
// WORKFLOW B: TARIQ HADDAD (Brand & Content Director) — Bilingual Content Calendar
// ============================================================================

const TARIQ_CALENDAR_SCHEMA = {
  type: 'array',
  description: 'A 5-day (Mon to Fri) weekly content calendar with 5 to 8 scheduled posts across 09:00, 12:00, and 15:00.',
  items: {
    type: 'object',
    properties: {
      day: { type: 'string', enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
      timeSlot: { type: 'string', enum: ['09:00', '12:00', '15:00'] },
      channel: { type: 'string', enum: ['LinkedIn', 'Instagram', 'WhatsApp', 'Email'] },
      title: { type: 'string', description: 'Short calendar card title (4-9 words).' },
      hook: { type: 'string', description: 'Scroll-stopping opening line or subject line.' },
      copy: { type: 'string', description: 'Full ready-to-review post/message body in the requested language mode.' },
      cta: { type: 'string', description: 'Clear call to action.' },
      visualBrief: { type: 'string', description: 'Concrete art direction / visual asset brief.' }
    },
    required: ['day', 'timeSlot', 'channel', 'title', 'hook', 'copy', 'cta', 'visualBrief']
  }
};

export async function runTariqContentCalendar({
  brandName,
  theme = '',
  languageMode = 'Bilingual EN/AR',
  actor = 'Georges Khoury'
}) {
  const agent = getAgentProfile('ai-tariq-haddad');
  const brand = getBrandBrain(brandName);
  const systemInstruction = buildSystemInstruction(agent, brand);

  const langGuidance =
    languageMode === 'Lebanese Arabic'
      ? 'Write hooks, copy, and CTAs in natural, executive Lebanese Arabic (using Arabic script, polished business-friendly Levantine tone — not stiff robotic MSA). Keep visualBrief clear in English.'
      : languageMode === 'Bilingual EN/AR'
      ? 'Provide crisp bilingual English + Lebanese Arabic copy (include both an English version and a natural Lebanese Arabic version inside copy) so the marketing team can publish across dual-language MENA channels.'
      : 'Write all hooks, copy, and CTAs in crisp, executive English.';

  const userPrompt = [
    `Generate a 5-day (Mon–Fri) weekly content calendar for ${brand.name}.`,
    theme ? `Campaign Theme: ${theme}` : `Campaign Theme: Outcomes-led demand generation for ${brand.products.join(', ')}.`,
    `Language Mode: ${languageMode}. ${langGuidance}`,
    'Produce 6 to 8 distinct slots spread across Mon, Tue, Wed, Thu, Fri and timeSlots 09:00, 12:00, and 15:00.',
    'Cover LinkedIn, Instagram, WhatsApp (rep-owned drafts), and Email.',
    'Return ONLY the JSON array matching the schema.'
  ].join('\n');

  const slots = await runGeminiProxy({
    systemInstruction,
    userPrompt,
    responseSchema: TARIQ_CALENDAR_SCHEMA,
    temperature: 0.65
  });

  if (!Array.isArray(slots) || !slots.length) {
    throw new Error('Tariq Haddad returned an empty calendar. Please try again.');
  }

  const channels = [...new Set(slots.map((s) => s.channel).filter(Boolean))];
  const normalizedSlots = slots.map((s, i) => ({
    id: `CAL-${Date.now()}-${i}`,
    day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(s.day) ? s.day : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][i % 5],
    timeSlot: ['09:00', '12:00', '15:00'].includes(s.timeSlot) ? s.timeSlot : '09:00',
    channel: s.channel || 'LinkedIn',
    title: s.title || 'Content piece',
    hook: s.hook || '',
    copy: s.copy || '',
    cta: s.cta || '',
    visualBrief: s.visualBrief || '',
    status: 'Pending approval'
  }));

  const titleLabel = theme
    ? `${brand.name} weekly calendar: ${theme}`
    : `${brand.name} 5-day content calendar (${languageMode})`;

  const saved = await submitAgentProposal(
    {
      brand: brand.name,
      type: 'Social campaign',
      agent: agent.name,
      initials: agent.initials,
      tone: agent.tone,
      title: titleLabel,
      objective: `Publish ${normalizedSlots.length} on-brand ${languageMode} assets across ${channels.join(', ')} for ${brand.name}.`,
      summary: `5-day Mon–Fri content calendar (${languageMode}) crafted by Tariq Haddad covering ${channels.join(', ')}. Approving this proposal will populate the live Content Calendar in Campaign Studio.`,
      budget: 'Owned + organic channels',
      channels,
      deliverables: normalizedSlots.map((s) => `${s.day} ${s.timeSlot} · ${s.channel}: ${s.title}`),
      rationale: `Aligned to ${brand.name}'s Brand Brain tone ("${brand.tone}") and target ICP (${brand.icp}).`,
      calendarSlots: normalizedSlots,
      languageMode,
      theme
    },
    { actor }
  );

  return saved;
}

// ============================================================================
// WORKFLOW C: NADIA MANSOUR (Sales Enablement Architect) — Client PDF Proposal
// ============================================================================

const NADIA_PROPOSAL_SCHEMA = {
  type: 'object',
  properties: {
    proposalTitle: { type: 'string', description: 'Formal executive proposal title.' },
    executiveSummary: { type: 'string', description: '3-4 sentence executive overview tailored to the client.' },
    problemStatement: { type: 'string', description: 'Clear articulation of the client pain and cost of inaction.' },
    proposedSolution: { type: 'string', description: 'How the recommended Vescio product solves their exact pain.' },
    deliverables: {
      type: 'array',
      items: { type: 'string' },
      description: '4 to 6 concrete implementation & enablement deliverables.'
    },
    pricingBreakdown: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          item: { type: 'string', description: 'Commercial line item name.' },
          usdAmount: { type: 'number', description: 'Annual or one-time USD price as a whole number.' },
          notes: { type: 'string', description: 'Scope note, tier reference, or billing basis.' }
        },
        required: ['item', 'usdAmount', 'notes']
      },
      description: '3 to 5 transparent line items summing close to the deal value.'
    },
    timelineWeeks: {
      type: 'array',
      items: { type: 'string' },
      description: '4 to 6 phased rollout milestones, e.g. "Weeks 1–2: Discovery & data migration".'
    },
    nextSteps: { type: 'string', description: 'Clear commercial next steps to move to signature.' }
  },
  required: [
    'proposalTitle',
    'executiveSummary',
    'problemStatement',
    'proposedSolution',
    'deliverables',
    'pricingBreakdown',
    'timelineWeeks',
    'nextSteps'
  ]
};

export async function runNadiaProposalBuilder({ leadId, actor = 'Georges Khoury' }) {
  const agent = getAgentProfile('ai-nadia-mansour');
  const { leads } = getStoreState();
  const lead = leads.find((l) => l.id === leadId);
  if (!lead) {
    throw new Error(`Lead ${leadId} was not found.`);
  }

  const brand = getBrandBrain(lead.brand);
  const systemInstruction = buildSystemInstruction(agent, brand);

  const userPrompt = [
    'Draft a tailored, executive-grade B2B commercial proposal for the following client opportunity:',
    `Client Company: ${lead.company}`,
    `Decision Maker: ${lead.contact} (${lead.title})`,
    `Brand & Recommended Product: ${lead.brand} — ${lead.product}`,
    `Target Deal Value (USD): $${Number(lead.value || 30000).toLocaleString('en-US')}`,
    `Current Pipeline Stage: ${lead.stage} (AI Lead Score: ${lead.score}/100)`,
    `Stated Client Pain: ${lead.pain}`,
    `Latest Sales Context: ${lead.last}`,
    `Applicable Brand Pricing Tiers: ${(brand.pricingTiers || []).join(', ')}`,
    'Ensure pricingBreakdown line items are realistic, commercially transparent, and sum cleanly near the Target Deal Value.'
  ].join('\n');

  const proposalData = await runGeminiProxy({
    systemInstruction,
    userPrompt,
    responseSchema: NADIA_PROPOSAL_SCHEMA,
    temperature: 0.35
  });

  const savedProposal = await saveLeadProposal(lead.id, proposalData, { actor });
  return savedProposal;
}

// ============================================================================
// WORKFLOW D: ZIAD (AI SDR) — 1-Click WhatsApp & Email Outreach
// ============================================================================

const ZIAD_OUTREACH_SCHEMA = {
  type: 'object',
  properties: {
    whatsappMessage: {
      type: 'string',
      description: 'Short, warm, personal WhatsApp message (2-4 concise sentences, no corporate fluff, ready for rep review).'
    },
    emailSubject: {
      type: 'string',
      description: 'Clear executive email subject line (4-10 words).'
    },
    emailBody: {
      type: 'string',
      description: 'Concise, tailored follow-up email body with a clear single CTA.'
    },
    followUpAngle: {
      type: 'string',
      description: 'One-sentence tactical guidance on when and how to follow up if there is no reply in 48 hours.'
    }
  },
  required: ['whatsappMessage', 'emailSubject', 'emailBody', 'followUpAngle']
};

export async function runZiadOutreachDraft({
  leadId,
  languageMode = 'English',
  actor = 'Georges Khoury'
}) {
  const agent = getAgentProfile('ai-ziad');
  const { leads } = getStoreState();
  const lead = leads.find((l) => l.id === leadId);
  if (!lead) {
    throw new Error(`Lead ${leadId} was not found.`);
  }

  const brand = getBrandBrain(lead.brand);
  const systemInstruction = buildSystemInstruction(agent, brand);
  const langRule =
    languageMode === 'Lebanese Arabic'
      ? 'Write whatsappMessage, emailSubject, and emailBody in warm, respectful, natural executive Lebanese Arabic (Arabic script, polished Levantine business register — not stiff MSA). Keep followUpAngle concise in English.'
      : 'Write whatsappMessage, emailSubject, emailBody, and followUpAngle in crisp, warm, executive English.';

  const userPrompt = [
    'Draft a personalized WhatsApp outreach message and matching follow-up email for a human sales rep to review and send:',
    `Language Mode: ${languageMode}. ${langRule}`,
    `Client Company: ${lead.company}`,
    `Decision Maker: ${lead.contact} (${lead.title})`,
    `Brand & Product: ${lead.brand} — ${lead.product}`,
    `Current Stage: ${lead.stage} (Deal Value: $${Number(lead.value || 0).toLocaleString('en-US')})`,
    `Stated Client Pain: ${lead.pain}`,
    `Latest Context: ${lead.last}`,
    lead.followUpTask ? `Current Follow-Up Objective: ${lead.followUpTask}` : '',
    `Sales Rep Sending This: ${lead.rep || actor}`,
    'Keep the WhatsApp message genuinely human, respectful, and conversational—never spammy.'
  ]
    .filter(Boolean)
    .join('\n');

  const data = await runGeminiProxy({
    systemInstruction,
    userPrompt,
    responseSchema: ZIAD_OUTREACH_SCHEMA,
    temperature: 0.55
  });

  const saved = await saveLeadOutreachDraft(
    lead.id,
    { ...data, languageMode },
    { actor }
  );
  return saved;
}

// ============================================================================
// WORKFLOW E: NADIA MANSOUR — 1-Tap Pre-Meeting Battlecard
// ============================================================================

const NADIA_BATTLECARD_SCHEMA = {
  type: 'object',
  properties: {
    openingHook: {
      type: 'string',
      description: 'Sharp 1-2 sentence opening hook to establish credibility in the first 60 seconds.'
    },
    topPainPoints: {
      type: 'array',
      items: { type: 'string' },
      description: '3 concise operational or financial pain points tailored to this client.'
    },
    recommendedProduct: {
      type: 'string',
      description: 'Recommended Vescio product and brief positioning fit.'
    },
    pricingAnchorUsd: {
      type: 'number',
      description: 'Recommended annual or initial USD commercial anchor as a whole number.'
    },
    likelyObjections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          objection: { type: 'string', description: 'Realistic buyer objection.' },
          rebuttal: { type: 'string', description: 'Calm, consultative, outcomes-led rebuttal.' }
        },
        required: ['objection', 'rebuttal']
      },
      description: '2 to 4 likely client objections paired with crisp rebuttals.'
    },
    closingGoal: {
      type: 'string',
      description: 'Specific next-step commitment the rep should secure before ending the meeting.'
    }
  },
  required: [
    'openingHook',
    'topPainPoints',
    'recommendedProduct',
    'pricingAnchorUsd',
    'likelyObjections',
    'closingGoal'
  ]
};

export async function runNadiaBattlecard({ leadId, actor = 'Georges Khoury' }) {
  const agent = getAgentProfile('ai-nadia-mansour');
  const { leads } = getStoreState();
  const lead = leads.find((l) => l.id === leadId);
  if (!lead) {
    throw new Error(`Lead ${leadId} was not found.`);
  }

  const brand = getBrandBrain(lead.brand);
  const systemInstruction = buildSystemInstruction(agent, brand);

  const userPrompt = [
    'Build a mobile-scannable pre-meeting battlecard for the field sales rep walking into this call:',
    `Client Company: ${lead.company}`,
    `Decision Maker: ${lead.contact} (${lead.title})`,
    `Brand & Product: ${lead.brand} — ${lead.product}`,
    `Current Pipeline Stage: ${lead.stage} (AI Score: ${lead.score}/100)`,
    `Estimated Value (USD): $${Number(lead.value || 25000).toLocaleString('en-US')}`,
    `Stated Client Pain: ${lead.pain}`,
    `Latest Context: ${lead.last}`,
    `Brand Pricing Tiers: ${(brand.pricingTiers || []).join(', ')}`,
    'Keep every item tight, practical, and easy to scan on a phone 2 minutes before a meeting.'
  ].join('\n');

  const data = await runGeminiProxy({
    systemInstruction,
    userPrompt,
    responseSchema: NADIA_BATTLECARD_SCHEMA,
    temperature: 0.4
  });

  const saved = await saveLeadBattlecard(lead.id, data, { actor });
  return saved;
}

// ============================================================================
// WORKFLOW F: ZERO-FRICTION POST-CALL AI LOGGER
// ============================================================================

const POST_CALL_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Clean 1-2 sentence CRM summary of the meeting outcome.'
    },
    recommendedStage: {
      type: 'string',
      enum: PIPELINE_STAGES,
      description: 'Best matching CRM pipeline stage based on the call note.'
    },
    estimatedValueUsd: {
      type: 'number',
      description: 'Updated estimated deal value in USD (whole number). Keep current value if note does not imply a change.'
    },
    nextFollowUpDate: {
      type: 'string',
      description: 'Recommended next follow-up date in strict YYYY-MM-DD format.'
    },
    followUpTask: {
      type: 'string',
      description: 'Concrete next action item for the rep.'
    },
    updatedPainPoints: {
      type: 'string',
      description: 'Refined client pain points incorporating any newly surfaced details.'
    },
    suggestedNextAction: {
      type: 'string',
      enum: ['proposal', 'whatsapp', 'demo', 'none'],
      description: 'Best immediate next action: proposal (build pricing/proposal), whatsapp (send follow-up), demo (schedule/run walkthrough), or none.'
    }
  },
  required: [
    'summary',
    'recommendedStage',
    'estimatedValueUsd',
    'nextFollowUpDate',
    'followUpTask',
    'updatedPainPoints',
    'suggestedNextAction'
  ]
};

export async function runPostCallParser({ leadId, rawNote, actor = 'Omar Farah' }) {
  const cleanNote = String(rawNote || '').trim();
  if (!cleanNote) {
    throw new Error('Enter a quick call note before parsing with AI.');
  }

  const { leads, aiEmployees } = getStoreState();
  const lead = leads.find((l) => l.id === leadId);
  if (!lead) {
    throw new Error(`Lead ${leadId} was not found.`);
  }

  const brand = getBrandBrain(lead.brand);
  const maya = aiEmployees.find((e) => e.id === 'ai-maya-lin');
  const systemInstruction = maya
    ? buildSystemInstruction(maya, brand)
    : [
        'You are the Vescio Growth OS CRM Operations Analyst.',
        `Active Brand: ${brand.name}. Products: ${(brand.products || []).join('; ')}. Pricing Tiers: ${(brand.pricingTiers || []).join(', ')}.`,
        'Convert rough field sales call notes into structured, accurate CRM updates in strict JSON.'
      ].join('\n');

  const todayIso = new Date().toISOString().slice(0, 10);
  const userPrompt = [
    `Today's Date: ${todayIso}`,
    `Sales Rep: ${actor}`,
    `Existing CRM Record:`,
    `- Company: ${lead.company} (${lead.contact}, ${lead.title})`,
    `- Brand & Product: ${lead.brand} — ${lead.product}`,
    `- Current Stage: ${lead.stage}`,
    `- Current Estimated Value (USD): ${Number(lead.value || 0)}`,
    `- Current Pain Points: ${lead.pain}`,
    '',
    `Raw Post-Call Note from Field Rep:`,
    `"${cleanNote}"`,
    '',
    'Parse this note into a clean CRM update. Resolve relative dates (e.g., "Thursday", "next week") against Today\'s Date into YYYY-MM-DD. If the note mentions pricing/proposal requests, set suggestedNextAction to "proposal". If a quick check-in or intro is needed, set "whatsapp".'
  ].join('\n');

  const parsed = await runGeminiProxy({
    systemInstruction,
    userPrompt,
    responseSchema: POST_CALL_SCHEMA,
    temperature: 0.25
  });

  return {
    leadId: lead.id,
    rawNote: cleanNote,
    summary: String(parsed.summary || '').trim(),
    recommendedStage: PIPELINE_STAGES.includes(parsed.recommendedStage) ? parsed.recommendedStage : lead.stage,
    estimatedValueUsd:
      Number.isFinite(Number(parsed.estimatedValueUsd)) && Number(parsed.estimatedValueUsd) > 0
        ? Math.round(Number(parsed.estimatedValueUsd))
        : Number(lead.value) || 0,
    nextFollowUpDate: String(parsed.nextFollowUpDate || '').trim().slice(0, 20),
    followUpTask: String(parsed.followUpTask || '').trim(),
    updatedPainPoints: String(parsed.updatedPainPoints || lead.pain).trim(),
    suggestedNextAction: ['proposal', 'whatsapp', 'demo', 'none'].includes(parsed.suggestedNextAction)
      ? parsed.suggestedNextAction
      : 'none'
  };
}

// ============================================================================
// WORKFLOW G: MAYA LIN (Growth & Lead-Gen Agent) — Lead Importer & AI ICP Scoring
// ============================================================================

function buildDualBrandSystemInstruction(agent, brands) {
  const brandBlocks = (brands || []).map((b) =>
    [
      `Brand: ${b.name} (${b.tagline || ''})`,
      `Description: ${b.description}`,
      `Products: ${(b.products || []).join('; ')}`,
      `Target ICP: ${b.icp}`,
      `Tone of Voice: ${b.tone}`,
      `Pricing Tiers: ${(b.pricingTiers || []).join(', ')}`
    ].join('\n')
  );

  return [
    `You are ${agent.name}, operating inside Vescio Growth OS (human-led, AI-operated marketing and sales operations).`,
    '',
    '=== FUNCTIONAL IDENTITY (STRICTLY FOLLOW) ===',
    `Role: ${agent.role}`,
    `Core Mandate: ${agent.mandate}`,
    `Core KPI: ${agent.kpi}`,
    `Decision Bias: ${agent.bias}`,
    `System Permissions: ${(agent.permissions || []).join(', ')}`,
    '',
    '=== PORTFOLIO BRAND BRAINS ===',
    brandBlocks.join('\n\n'),
    '',
    '=== OPERATING GUARDRAILS ===',
    '- Output strictly valid JSON conforming to the provided responseSchema. Do not include markdown fences or commentary.',
    '- Be commercially rigorous, concise, and grounded in the two Vescio Brand Brains (Vescio AI vs. Vescio Sports).'
  ].join('\n');
}

function normalizeCompanyKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\b(llc|ltd|inc|corp|co|sarl|sal|group|holding|holdings)\b/g, '')
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, '')
    .trim();
}

function normalizePhoneKey(phone) {
  const digits = String(phone || '').replace(/\D+/g, '');
  if (digits.length < 7) return '';
  return digits.slice(-8);
}

function normalizeEmailKey(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean || !clean.includes('@') || clean.startsWith('tbd@')) return '';
  return clean;
}

function parseCsvMatrix(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) {
    rows.push(row);
  }
  return rows;
}

function mapObjectToRawLead(obj) {
  if (!obj || typeof obj !== 'object') return null;
  const normalized = {};
  Object.entries(obj).forEach(([k, v]) => {
    const key = String(k || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '');
    normalized[key] = v === null || v === undefined ? '' : String(v).trim();
  });

  const pick = (...keys) => {
    for (const k of keys) {
      if (normalized[k]) return normalized[k];
    }
    return '';
  };

  const company = pick('company', 'companyname', 'business', 'businessname', 'organization', 'org', 'account', 'accountname', 'club', 'federation', 'name');
  if (!company) return null;

  return {
    company,
    contact: pick('contact', 'contactname', 'decisionmaker', 'person', 'fullname', 'owner'),
    title: pick('title', 'jobtitle', 'role', 'position'),
    industry: pick('industry', 'category', 'sector', 'vertical', 'type'),
    city: pick('city', 'location', 'region', 'country', 'address'),
    phone: pick('phone', 'phonenumber', 'mobile', 'whatsapp', 'tel', 'telephone'),
    email: pick('email', 'emailaddress', 'mail'),
    website: pick('website', 'url', 'domain', 'site'),
    notes: pick('notes', 'note', 'pain', 'description', 'summary', 'context', 'comments')
  };
}

const KNOWN_HEADER_KEYS = new Set([
  'company', 'companyname', 'name', 'business', 'businessname', 'organization', 'account', 'club',
  'contact', 'contactname', 'decisionmaker', 'title', 'role',
  'industry', 'category', 'sector', 'vertical',
  'city', 'location', 'country',
  'phone', 'mobile', 'whatsapp', 'tel',
  'email', 'mail', 'website', 'url', 'domain', 'notes', 'note', 'pain', 'description'
]);

export function parseRawLeadImport(rawText, existingLeads = []) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) {
    return { leads: [], truncated: false, totalDetected: 0 };
  }

  let extracted = [];

  // 1. Try JSON first if input starts with [ or {
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsedJson = JSON.parse(trimmed);
      const arr = Array.isArray(parsedJson)
        ? parsedJson
        : Array.isArray(parsedJson.leads)
        ? parsedJson.leads
        : Array.isArray(parsedJson.data)
        ? parsedJson.data
        : Array.isArray(parsedJson.items)
        ? parsedJson.items
        : [];
      extracted = arr.map(mapObjectToRawLead).filter(Boolean);
    } catch {
      extracted = [];
    }
  }

  // 2. Otherwise parse CSV or delimiter-separated lines
  if (!extracted.length) {
    const firstLine = trimmed.split(/\r?\n/)[0] || '';
    const usesPipe = !firstLine.includes(',') && firstLine.includes('|');
    const usesTab = !firstLine.includes(',') && !usesPipe && firstLine.includes('\t');

    let matrix = [];
    if (usesPipe || usesTab) {
      const sep = usesPipe ? '|' : '\t';
      matrix = trimmed
        .split(/\r?\n/)
        .map((line) => line.split(sep).map((c) => c.trim()))
        .filter((r) => r.some((c) => c.length > 0));
    } else {
      matrix = parseCsvMatrix(trimmed);
    }

    if (matrix.length) {
      const firstRowKeys = matrix[0].map((cell) =>
        String(cell || '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '')
      );
      const headerHits = firstRowKeys.filter((k) => KNOWN_HEADER_KEYS.has(k)).length;
      const hasHeader = headerHits >= 2 || (matrix.length > 1 && headerHits >= 1 && firstRowKeys[0] !== '');

      if (hasHeader) {
        const headers = matrix[0];
        for (let i = 1; i < matrix.length; i++) {
          const row = matrix[i];
          const obj = {};
          headers.forEach((h, idx) => {
            obj[h] = row[idx] || '';
          });
          const mapped = mapObjectToRawLead(obj);
          if (mapped) extracted.push(mapped);
        }
      } else {
        // Headerless lines: Company, Industry, City, Phone, Email, Website, Notes
        for (const row of matrix) {
          const company = (row[0] || '').trim();
          if (!company) continue;
          extracted.push({
            company,
            contact: '',
            title: '',
            industry: (row[1] || '').trim(),
            city: (row[2] || '').trim(),
            phone: (row[3] || '').trim(),
            email: (row[4] || '').trim(),
            website: (row[5] || '').trim(),
            notes: (row.slice(6).join(' · ') || '').trim()
          });
        }
      }
    }
  }

  const totalDetected = extracted.length;
  const MAX_BATCH = 60;
  const truncated = totalDetected > MAX_BATCH;
  const bounded = extracted.slice(0, MAX_BATCH);

  // Build deduplication lookup sets from existing CRM leads
  const existingCompanies = new Set();
  const existingPhones = new Set();
  const existingEmails = new Set();

  (existingLeads || []).forEach((l) => {
    const ck = normalizeCompanyKey(l.company);
    const pk = normalizePhoneKey(l.phone);
    const ek = normalizeEmailKey(l.email);
    if (ck) existingCompanies.add(ck);
    if (pk) existingPhones.add(pk);
    if (ek) existingEmails.add(ek);
  });

  const batchCompanies = new Set();
  const batchPhones = new Set();
  const batchEmails = new Set();

  const leads = bounded.map((item, idx) => {
    const ck = normalizeCompanyKey(item.company);
    const pk = normalizePhoneKey(item.phone);
    const ek = normalizeEmailKey(item.email);

    let isDuplicate = false;
    let duplicateReason = '';

    if (ck && existingCompanies.has(ck)) {
      isDuplicate = true;
      duplicateReason = 'Existing CRM company';
    } else if (pk && existingPhones.has(pk)) {
      isDuplicate = true;
      duplicateReason = 'Existing CRM phone';
    } else if (ek && existingEmails.has(ek)) {
      isDuplicate = true;
      duplicateReason = 'Existing CRM email';
    } else if (
      (ck && batchCompanies.has(ck)) ||
      (pk && batchPhones.has(pk)) ||
      (ek && batchEmails.has(ek))
    ) {
      isDuplicate = true;
      duplicateReason = 'Duplicate in import batch';
    }

    if (ck) batchCompanies.add(ck);
    if (pk) batchPhones.add(pk);
    if (ek) batchEmails.add(ek);

    return {
      index: idx,
      ...item,
      isDuplicate,
      duplicateReason
    };
  });

  return { leads, truncated, totalDetected };
}

const MAYA_SCORE_SCHEMA = {
  type: 'object',
  properties: {
    scoredLeads: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          index: { type: 'integer', description: 'Exact numeric index matching the input lead.' },
          company: { type: 'string', description: 'Company or organization name.' },
          recommendedBrand: {
            type: 'string',
            enum: ['Vescio AI', 'Vescio Sports'],
            description: 'Best matching Vescio brand based on the Brand Brains.'
          },
          recommendedProduct: {
            type: 'string',
            description: 'Specific Vescio product recommendation from the chosen Brand Brain.'
          },
          score: {
            type: 'integer',
            description: 'ICP fit score from 0 to 100.'
          },
          tier: {
            type: 'string',
            enum: ['A', 'B', 'C'],
            description: 'Tier A (score 80-100, high-priority), Tier B (score 60-79, viable), Tier C (score 0-59, low priority).'
          },
          estimatedValueUsd: {
            type: 'number',
            description: 'Realistic initial annual deal value in USD aligned to the Brand Brain pricing tiers.'
          },
          painHypothesis: {
            type: 'string',
            description: '1-2 sentence commercial pain hypothesis tailored to this prospect.'
          },
          fitRationale: {
            type: 'string',
            description: 'Concise 1 sentence rationale explaining the brand/product fit and score.'
          }
        },
        required: [
          'index',
          'company',
          'recommendedBrand',
          'recommendedProduct',
          'score',
          'tier',
          'estimatedValueUsd',
          'painHypothesis',
          'fitRationale'
        ]
      }
    }
  },
  required: ['scoredLeads']
};

export async function runMayaLeadScorer({ parsedLeads = [], onProgress } = {}) {
  if (!Array.isArray(parsedLeads) || !parsedLeads.length) {
    throw new Error('No leads available to score. Upload a CSV/JSON file or paste leads first.');
  }

  const agent = getAgentProfile('ai-maya-lin');
  const { brands } = getStoreState();
  const systemInstruction = buildDualBrandSystemInstruction(agent, brands);

  const CHUNK_SIZE = 15;
  const totalBatches = Math.ceil(parsedLeads.length / CHUNK_SIZE);
  const scoredByIndex = new Map();

  for (let b = 0; b < totalBatches; b++) {
    const chunk = parsedLeads.slice(b * CHUNK_SIZE, (b + 1) * CHUNK_SIZE);
    if (typeof onProgress === 'function') {
      onProgress({
        batchIndex: b + 1,
        totalBatches,
        scoredCount: scoredByIndex.size,
        totalCount: parsedLeads.length
      });
    }

    const compactInput = chunk.map((l) => ({
      index: l.index,
      company: l.company,
      contact: l.contact || '',
      title: l.title || '',
      industry: l.industry || '',
      city: l.city || '',
      phone: l.phone || '',
      email: l.email || '',
      website: l.website || '',
      notes: l.notes || ''
    }));

    const userPrompt = [
      `Evaluate and ICP-score the following batch of ${chunk.length} B2B prospects against BOTH Brand Brains (Vescio AI vs. Vescio Sports).`,
      'Rules:',
      '- Assign each lead to either "Vescio AI" (B2B enterprises, clinics, distributors, hospitality, retail, SaaS/ops) or "Vescio Sports" (sports federations, clubs, academies, stadiums, leagues, tournament organizers).',
      '- Pick a real product from that brand\'s Products list and estimate a realistic annual USD deal value aligned with its Pricing Tiers.',
      '- Score strictly 0–100: Tier A = 80–100 (strong immediate ICP fit), Tier B = 60–79 (moderate fit), Tier C = 0–59 (weak/low fit).',
      '- Preserve the exact numeric "index" for every lead in the batch.',
      '',
      'Prospects JSON:',
      JSON.stringify(compactInput)
    ].join('\n');

    const data = await runGeminiProxy({
      systemInstruction,
      userPrompt,
      responseSchema: MAYA_SCORE_SCHEMA,
      temperature: 0.25
    });

    const list = Array.isArray(data?.scoredLeads) ? data.scoredLeads : [];
    list.forEach((s) => {
      const idx = Number(s.index);
      if (Number.isInteger(idx)) {
        scoredByIndex.set(idx, s);
      }
    });
  }

  return parsedLeads.map((lead) => {
    const scored = scoredByIndex.get(lead.index);
    const score = scored ? Math.max(0, Math.min(100, Math.round(Number(scored.score) || 50))) : 55;
    const derivedTier = score >= 80 ? 'A' : score >= 60 ? 'B' : 'C';
    const tier = scored && ['A', 'B', 'C'].includes(scored.tier) ? scored.tier : derivedTier;
    const recommendedBrand =
      scored && (scored.recommendedBrand === 'Vescio Sports' || scored.recommendedBrand === 'Vescio AI')
        ? scored.recommendedBrand
        : 'Vescio AI';

    return {
      ...lead,
      recommendedBrand,
      recommendedProduct:
        String(scored?.recommendedProduct || '').trim() ||
        (recommendedBrand === 'Vescio Sports' ? 'Club Operations Platform' : 'AI Support Agent'),
      score,
      tier,
      estimatedValueUsd:
        Number.isFinite(Number(scored?.estimatedValueUsd)) && Number(scored.estimatedValueUsd) > 0
          ? Math.round(Number(scored.estimatedValueUsd))
          : recommendedBrand === 'Vescio Sports'
          ? 28000
          : 18000,
      painHypothesis:
        String(scored?.painHypothesis || '').trim() ||
        lead.notes ||
        'Manual customer workflows creating operational bottlenecks.',
      fitRationale:
        String(scored?.fitRationale || '').trim() ||
        'Scored against active Brand Brain ICP and pricing structure.'
    };
  });
}

// ============================================================================
// WORKFLOW H: DAVID PARK (Performance Analyst) — Live Analytics Audit & Pivot
// ============================================================================

const DAVID_AUDIT_SCHEMA = {
  type: 'object',
  properties: {
    executiveVerdict: {
      type: 'string',
      description: 'Blunt, data-backed 2-3 sentence executive verdict on revenue health and funnel efficiency.'
    },
    healthScore: {
      type: 'integer',
      description: 'Overall revenue operations health score from 0 to 100.'
    },
    redFlags: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          area: { type: 'string', description: 'Short area label (e.g. 24h SLA Discipline, Stage Bottleneck, Brand Imbalance).' },
          detail: { type: 'string', description: 'Specific quantitative evidence and commercial impact.' },
          severity: { type: 'string', enum: ['high', 'medium'] }
        },
        required: ['area', 'detail', 'severity']
      },
      description: '2 to 5 concrete operational or funnel red flags.'
    },
    killRecommendations: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 low-ROI initiatives, stalled deal patterns, or wasted efforts to stop immediately.'
    },
    repCoachingNotes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          rep: { type: 'string', description: 'Sales rep full name.' },
          issue: { type: 'string', description: 'Specific performance or SLA gap observed in live metrics.' },
          action: { type: 'string', description: 'Concrete 48-hour corrective coaching action.' }
        },
        required: ['rep', 'issue', 'action']
      },
      description: 'Targeted coaching notes for reps based on their pipeline, win rate, and SLA breaches.'
    },
    recommendedPivot: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Crisp executive proposal title for the Approval Queue.' },
        brand: { type: 'string', enum: ['Vescio AI', 'Vescio Sports'] },
        objective: { type: 'string', description: 'Measurable 14-day revenue or conversion objective.' },
        summary: { type: 'string', description: '2-3 sentence explanation of the strategic pivot.' },
        rationale: { type: 'string', description: 'Quantitative rationale referencing pipeline, win rate, or SLA data.' },
        deliverables: {
          type: 'array',
          items: { type: 'string' },
          description: '3 to 5 concrete execution deliverables.'
        }
      },
      required: ['title', 'brand', 'objective', 'summary', 'rationale', 'deliverables']
    }
  },
  required: [
    'executiveVerdict',
    'healthScore',
    'redFlags',
    'killRecommendations',
    'repCoachingNotes',
    'recommendedPivot'
  ]
};

export async function runDavidPerformanceAudit({ brandFilter = 'All Brands' } = {}) {
  const agent = getAgentProfile('ai-david-park');
  const { brands, approvals, activities } = getStoreState();
  const analytics = computePerformanceAnalytics(brandFilter);
  const systemInstruction = buildDualBrandSystemInstruction(agent, brands);

  const pendingApprovals = approvals
    .filter((a) => a.status === 'PENDING' && (brandFilter === 'All Brands' || a.brand === brandFilter))
    .map((a) => ({ id: a.id, brand: a.brand, type: a.type, title: a.title, budget: a.budget }));

  const snapshot = {
    scope: brandFilter,
    totals: {
      totalLeads: analytics.totalLeads,
      openDealsCount: analytics.openDealsCount,
      totalOpenPipelineUsd: analytics.totalOpenPipeline,
      totalWonUsd: analytics.totalWonUsd,
      wonCount: analytics.wonDealsCount,
      lostCount: analytics.lostDealsCount,
      overallWinRatePct: analytics.overallWinRatePct,
      activeSlaBreachesCount: analytics.slaBreaches.length
    },
    stageBreakdown: analytics.stageBreakdown,
    brandSplit: analytics.brandSplit,
    repLeaderboard: analytics.repLeaderboard,
    slaBreachedDeals: analytics.slaBreaches.map((b) => ({
      company: b.company,
      brand: b.brand,
      stage: b.stage,
      valueUsd: b.value,
      rep: b.rep,
      hoursOverdue: b.hoursOverdue
    })),
    pendingApprovals,
    recentActivitiesCount: (activities || []).length
  };

  const userPrompt = [
    `Perform a ruthless, executive-grade live performance & pipeline audit for scope: ${brandFilter}.`,
    'Cite exact dollar figures, stage counts, rep names, and SLA breach hours from the telemetry below. Do not sugarcoat bottlenecks.',
    'Also craft ONE high-leverage recommendedPivot ready to submit directly to the CEO Approval Queue.',
    '',
    'Live Growth OS Telemetry JSON:',
    JSON.stringify(snapshot)
  ].join('\n');

  const data = await runGeminiProxy({
    systemInstruction,
    userPrompt,
    responseSchema: DAVID_AUDIT_SCHEMA,
    temperature: 0.35
  });

  const pivotBrand =
    data?.recommendedPivot?.brand === 'Vescio Sports' || data?.recommendedPivot?.brand === 'Vescio AI'
      ? data.recommendedPivot.brand
      : brandFilter === 'Vescio Sports'
      ? 'Vescio Sports'
      : 'Vescio AI';

  return {
    generatedAt: new Date().toISOString(),
    brandFilter,
    healthScore: Math.max(0, Math.min(100, Math.round(Number(data?.healthScore) || 68))),
    executiveVerdict: String(data?.executiveVerdict || '').trim(),
    redFlags: Array.isArray(data?.redFlags)
      ? data.redFlags.map((rf) => ({
          area: String(rf.area || 'Operations').trim(),
          detail: String(rf.detail || '').trim(),
          severity: rf.severity === 'high' ? 'high' : 'medium'
        }))
      : [],
    killRecommendations: Array.isArray(data?.killRecommendations)
      ? data.killRecommendations.map((k) => String(k || '').trim()).filter(Boolean)
      : [],
    repCoachingNotes: Array.isArray(data?.repCoachingNotes)
      ? data.repCoachingNotes.map((r) => ({
          rep: String(r.rep || 'Rep').trim(),
          issue: String(r.issue || '').trim(),
          action: String(r.action || '').trim()
        }))
      : [],
    recommendedPivot: {
      title: String(data?.recommendedPivot?.title || 'Pipeline conversion & SLA discipline pivot').trim(),
      brand: pivotBrand,
      objective: String(data?.recommendedPivot?.objective || 'Eliminate 24h SLA breaches and accelerate late-stage conversion.').trim(),
      summary: String(data?.recommendedPivot?.summary || '').trim(),
      rationale: String(data?.recommendedPivot?.rationale || '').trim(),
      deliverables: Array.isArray(data?.recommendedPivot?.deliverables)
        ? data.recommendedPivot.deliverables.map((d) => String(d || '').trim()).filter(Boolean)
        : []
    },
    snapshot: snapshot.totals
  };
}

export async function submitDavidPivotToApprovals(pivot, { actor = 'Georges Khoury' } = {}) {
  if (!pivot || !pivot.title) {
    throw new Error('No recommended pivot available to submit.');
  }
  const { aiEmployees } = getStoreState();
  const david = aiEmployees.find((e) => e.id === 'ai-david-park');

  const saved = await submitAgentProposal(
    {
      brand: pivot.brand === 'Vescio Sports' ? 'Vescio Sports' : 'Vescio AI',
      type: 'Performance change',
      agent: david?.name || 'David Park',
      initials: david?.initials || 'DP',
      tone: david?.tone || 'green',
      title: pivot.title,
      objective: pivot.objective || 'Optimize pipeline conversion and revenue efficiency.',
      summary: pivot.summary || pivot.rationale || 'Performance audit recommended pivot.',
      budget: 'Reallocation / Ops Pivot',
      channels: ['CRM', 'Sales Ops'],
      deliverables:
        Array.isArray(pivot.deliverables) && pivot.deliverables.length
          ? pivot.deliverables
          : ['Enforce 24h SLA escalation', 'Re-prioritize high-score deals'],
      rationale: pivot.rationale || 'Backed by David Park live revenue operations audit.'
    },
    { actor }
  );

  return saved;
}

