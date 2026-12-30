import {
  PIPELINE_STAGES,
  SALES_REPS,
  SEED_BRANDS,
  SEED_AI_EMPLOYEES,
  SEED_APPROVALS,
  SEED_LEADS,
  SEED_ACTIVITIES,
  SEED_ALERTS,
  SEED_CAMPAIGNS,
  SEED_NUDGES
} from './seed.js';
import { getFirebaseState, handleFirestoreError, OperationType } from './firebase.js';
import { canEditLead, isLeadUnassigned } from './auth.js';

const LOCAL_STORE_KEY = 'vescio_growth_os_store_v1';

const COLLECTIONS = {
  brands: 'brands',
  aiEmployees: 'ai_employees',
  approvals: 'approval_queue',
  leads: 'crm_leads',
  activities: 'crm_activities',
  campaigns: 'campaigns',
  nudges: 'rep_nudges'
};

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function defaultSnapshot() {
  return {
    brands: clone(SEED_BRANDS),
    aiEmployees: clone(SEED_AI_EMPLOYEES),
    approvals: clone(SEED_APPROVALS),
    leads: clone(SEED_LEADS),
    activities: clone(SEED_ACTIVITIES),
    alerts: clone(SEED_ALERTS),
    campaigns: clone(SEED_CAMPAIGNS),
    nudges: clone(SEED_NUDGES)
  };
}

let storeData = {
  mode: 'local',
  ready: false,
  syncError: null,
  ...defaultSnapshot()
};

const listeners = new Set();
let activeUnsubscribers = [];
let seedingPromise = null;

function emit() {
  for (const fn of listeners) {
    try {
      fn(storeData);
    } catch (err) {
      console.error('Store listener error:', err);
    }
  }
}

export function subscribeStore(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getStoreState() {
  return storeData;
}

function normalizeCampaigns(raw) {
  const fallback = clone(SEED_CAMPAIGNS);
  if (!raw || typeof raw !== 'object') return fallback;
  return {
    activeSprint: raw.activeSprint && raw.activeSprint.title ? raw.activeSprint : fallback.activeSprint,
    calendars: {
      'Vescio AI': Array.isArray(raw.calendars?.['Vescio AI'])
        ? raw.calendars['Vescio AI']
        : fallback.calendars['Vescio AI'],
      'Vescio Sports': Array.isArray(raw.calendars?.['Vescio Sports'])
        ? raw.calendars['Vescio Sports']
        : fallback.calendars['Vescio Sports']
    }
  };
}

function normalizeLead(lead) {
  const seedMatch = SEED_LEADS.find((s) => s.id === lead.id);
  const repMatch = SALES_REPS.find(
    (r) =>
      (lead.ownerUid && r.uid === lead.ownerUid) ||
      (lead.owner && r.owner === lead.owner) ||
      (lead.rep && r.rep.toLowerCase() === String(lead.rep).toLowerCase())
  );
  return {
    ...lead,
    ownerUid: lead.ownerUid !== undefined ? lead.ownerUid : repMatch ? repMatch.uid : seedMatch?.ownerUid || '',
    lastTouchedAt: lead.lastTouchedAt || seedMatch?.lastTouchedAt || lead.updatedAt || lead.createdAt || '',
    nextFollowUpDate: lead.nextFollowUpDate !== undefined ? lead.nextFollowUpDate : seedMatch?.nextFollowUpDate || '',
    followUpTask: lead.followUpTask !== undefined ? lead.followUpTask : seedMatch?.followUpTask || '',
    battlecard: lead.battlecard || null,
    outreachDraft: lead.outreachDraft || null,
    proposals: Array.isArray(lead.proposals) ? lead.proposals : []
  };
}

function loadLocalSnapshot() {
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) {
      const seeded = defaultSnapshot();
      saveLocalSnapshot(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return {
      brands: Array.isArray(parsed.brands) && parsed.brands.length ? parsed.brands : clone(SEED_BRANDS),
      aiEmployees:
        Array.isArray(parsed.aiEmployees) && parsed.aiEmployees.length
          ? parsed.aiEmployees
          : clone(SEED_AI_EMPLOYEES),
      approvals: Array.isArray(parsed.approvals) ? parsed.approvals : clone(SEED_APPROVALS),
      leads: Array.isArray(parsed.leads) ? parsed.leads.map(normalizeLead) : clone(SEED_LEADS),
      activities: Array.isArray(parsed.activities) ? parsed.activities : clone(SEED_ACTIVITIES),
      alerts: Array.isArray(parsed.alerts) && parsed.alerts.length ? parsed.alerts : clone(SEED_ALERTS),
      campaigns: normalizeCampaigns(parsed.campaigns),
      nudges: Array.isArray(parsed.nudges) ? parsed.nudges : clone(SEED_NUDGES)
    };
  } catch {
    const seeded = defaultSnapshot();
    saveLocalSnapshot(seeded);
    return seeded;
  }
}

function saveLocalSnapshot(data) {
  try {
    localStorage.setItem(
      LOCAL_STORE_KEY,
      JSON.stringify({
        brands: data.brands,
        aiEmployees: data.aiEmployees,
        approvals: data.approvals,
        leads: data.leads,
        activities: data.activities,
        alerts: data.alerts,
        campaigns: data.campaigns,
        nudges: data.nudges || []
      })
    );
  } catch (err) {
    console.warn('Unable to persist store to localStorage:', err);
  }
}

export function teardownStore() {
  for (const unsub of activeUnsubscribers) {
    try {
      unsub();
    } catch {
      // ignore
    }
  }
  activeUnsubscribers = [];
}

function buildCampaignDocs(campaignsObj) {
  return [
    { id: 'active-sprint', kind: 'sprint', ...clone(campaignsObj.activeSprint) },
    {
      id: 'calendar-vescio-ai',
      kind: 'calendar',
      brand: 'Vescio AI',
      slots: clone(campaignsObj.calendars['Vescio AI'] || [])
    },
    {
      id: 'calendar-vescio-sports',
      kind: 'calendar',
      brand: 'Vescio Sports',
      slots: clone(campaignsObj.calendars['Vescio Sports'] || [])
    }
  ];
}

function parseCampaignDocs(rows) {
  const next = clone(storeData.campaigns || SEED_CAMPAIGNS);
  for (const docRow of rows) {
    if (docRow.id === 'active-sprint' || docRow.kind === 'sprint') {
      next.activeSprint = { ...next.activeSprint, ...docRow };
    } else if (docRow.id === 'calendar-vescio-ai' || (docRow.kind === 'calendar' && docRow.brand === 'Vescio AI')) {
      next.calendars['Vescio AI'] = Array.isArray(docRow.slots) ? docRow.slots : [];
    } else if (
      docRow.id === 'calendar-vescio-sports' ||
      (docRow.kind === 'calendar' && docRow.brand === 'Vescio Sports')
    ) {
      next.calendars['Vescio Sports'] = Array.isArray(docRow.slots) ? docRow.slots : [];
    }
  }
  return normalizeCampaigns(next);
}

async function seedFirestoreIfEmpty(db, fsMod) {
  if (seedingPromise) return seedingPromise;

  seedingPromise = (async () => {
    const pairs = [
      [COLLECTIONS.brands, SEED_BRANDS],
      [COLLECTIONS.aiEmployees, SEED_AI_EMPLOYEES],
      [COLLECTIONS.approvals, SEED_APPROVALS],
      [COLLECTIONS.leads, SEED_LEADS],
      [COLLECTIONS.activities, SEED_ACTIVITIES],
      [COLLECTIONS.campaigns, buildCampaignDocs(SEED_CAMPAIGNS)]
    ];

    for (const [colName, items] of pairs) {
      try {
        const snap = await fsMod.getDocs(fsMod.query(fsMod.collection(db, colName), fsMod.limit(1)));
        if (snap.empty) {
          for (const item of items) {
            await fsMod.setDoc(fsMod.doc(db, colName, item.id), clone(item));
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, colName);
        throw err;
      }
    }
  })();

  try {
    await seedingPromise;
  } finally {
    seedingPromise = null;
  }
}

function sortBrands(list) {
  return [...list].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

function sortEmployees(list) {
  return [...list].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

function sortByCreatedDesc(list) {
  return [...list].sort((a, b) => {
    const ta = Date.parse(a.createdAt || '') || 0;
    const tb = Date.parse(b.createdAt || '') || 0;
    return tb - ta;
  });
}

export async function initStore({ user } = {}) {
  teardownStore();
  const fb = getFirebaseState();

  if (fb.mode !== 'firebase' || !fb.db || !fb.sdk || !user) {
    const local = loadLocalSnapshot();
    storeData = {
      mode: 'local',
      ready: true,
      syncError: null,
      ...local
    };
    emit();
    return storeData;
  }

  const { db, sdk } = fb;
  const fsMod = sdk.fsMod;

  try {
    await seedFirestoreIfEmpty(db, fsMod);

    storeData = {
      ...storeData,
      mode: 'firebase',
      ready: true,
      syncError: null,
      alerts: clone(SEED_ALERTS)
    };

    const attach = (colName, key, transform) => {
      const q = fsMod.query(fsMod.collection(db, colName), fsMod.limit(100));
      const unsub = fsMod.onSnapshot(
        q,
        (snapshot) => {
          const rows = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          storeData = {
            ...storeData,
            mode: 'firebase',
            ready: true,
            syncError: null,
            [key]: transform ? transform(rows) : rows
          };
          emit();
        },
        (error) => {
          const info = handleFirestoreError(error, OperationType.LIST, colName);
          storeData = {
            ...storeData,
            syncError: info.error
          };
          emit();
        }
      );
      activeUnsubscribers.push(unsub);
    };

    attach(COLLECTIONS.brands, 'brands', sortBrands);
    attach(COLLECTIONS.aiEmployees, 'aiEmployees', sortEmployees);
    attach(COLLECTIONS.approvals, 'approvals', sortByCreatedDesc);
    attach(COLLECTIONS.leads, 'leads', (rows) => sortByCreatedDesc(rows).map(normalizeLead));
    attach(COLLECTIONS.activities, 'activities', sortByCreatedDesc);
    attach(COLLECTIONS.campaigns, 'campaigns', parseCampaignDocs);
    attach(COLLECTIONS.nudges, 'nudges', sortByCreatedDesc);
    emit();
    return storeData;
  } catch (error) {
    const info = handleFirestoreError(error, OperationType.GET, 'store_init');
    const local = loadLocalSnapshot();
    storeData = {
      mode: 'local',
      ready: true,
      syncError: `Firestore unavailable (${info.error}). Running in Local Persistence Mode.`,
      ...local
    };
    emit();
    return storeData;
  }
}

async function persistDoc(colName, id, data, op = OperationType.WRITE) {
  const fb = getFirebaseState();
  if (storeData.mode === 'firebase' && fb.db && fb.sdk) {
    try {
      await fb.sdk.fsMod.setDoc(fb.sdk.fsMod.doc(fb.db, colName, id), data, { merge: true });
      return;
    } catch (err) {
      handleFirestoreError(err, op, `${colName}/${id}`);
      throw err;
    }
  }
  saveLocalSnapshot(storeData);
}

export async function logActivity({ actor, action, brand = 'All Brands' }) {
  const nowIso = new Date().toISOString();
  const entry = {
    id: `ACT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    actor: String(actor || 'Georges Khoury').slice(0, 80),
    action: String(action || '').slice(0, 220),
    time: 'Just now',
    brand: String(brand || 'All Brands'),
    createdAt: nowIso
  };

  storeData = {
    ...storeData,
    activities: [entry, ...storeData.activities].slice(0, 50)
  };
  emit();

  await persistDoc(COLLECTIONS.activities, entry.id, entry, OperationType.CREATE);
  return entry;
}

export async function submitAgentProposal(proposalInput, { actor = 'Georges Khoury' } = {}) {
  const nextNum = 32 + storeData.approvals.length + Math.floor(Math.random() * 10);
  const id = `AP-${String(nextNum).padStart(3, '0')}`;
  const nowIso = new Date().toISOString();
  const cleanBrand = proposalInput.brand === 'Vescio Sports' ? 'Vescio Sports' : 'Vescio AI';

  const proposal = {
    id,
    title: String(proposalInput.title || 'AI Proposal').trim().slice(0, 160),
    type: String(proposalInput.type || 'Weekly sprint'),
    agent: String(proposalInput.agent || 'Elena Vance'),
    initials: String(proposalInput.initials || 'EV').slice(0, 3),
    tone: String(proposalInput.tone || ''),
    date: 'Just now',
    brand: cleanBrand,
    summary: String(proposalInput.summary || '').trim().slice(0, 800),
    objective: String(proposalInput.objective || '').trim().slice(0, 500),
    budget: String(proposalInput.budget || 'TBD').trim().slice(0, 100),
    channels: Array.isArray(proposalInput.channels)
      ? proposalInput.channels.map((c) => String(c).trim()).filter(Boolean).slice(0, 6)
      : ['LinkedIn'],
    deliverables: Array.isArray(proposalInput.deliverables)
      ? proposalInput.deliverables.map((d) => String(d).trim()).filter(Boolean).slice(0, 12)
      : [],
    rationale: String(proposalInput.rationale || '').trim().slice(0, 800),
    tasks: Array.isArray(proposalInput.tasks) ? proposalInput.tasks : [],
    calendarSlots: Array.isArray(proposalInput.calendarSlots) ? proposalInput.calendarSlots : [],
    languageMode: proposalInput.languageMode ? String(proposalInput.languageMode) : '',
    theme: proposalInput.theme ? String(proposalInput.theme) : '',
    status: 'PENDING',
    editNotes: '',
    decidedBy: null,
    decidedAt: null,
    createdBy: String(actor),
    createdAt: nowIso
  };

  storeData = {
    ...storeData,
    approvals: [proposal, ...storeData.approvals]
  };
  emit();

  await persistDoc(COLLECTIONS.approvals, id, proposal, OperationType.CREATE);
  await logActivity({
    actor: proposal.agent,
    action: `submitted ${proposal.type.toLowerCase()} "${proposal.title}" for CEO approval (${id})`,
    brand: cleanBrand
  });
  return proposal;
}

export async function decideApproval(id, status, { editNotes, actor = 'Georges Khoury' } = {}) {
  const validStatus = ['PENDING', 'APPROVED', 'REJECTED'].includes(status) ? status : 'PENDING';
  const existing = storeData.approvals.find((a) => a.id === id);
  if (!existing) throw new Error(`Proposal ${id} not found.`);

  const decidedAt = new Date().toISOString();
  const updated = {
    ...existing,
    status: validStatus,
    editNotes: editNotes !== undefined ? String(editNotes).trim().slice(0, 1000) : existing.editNotes || '',
    decidedBy: String(actor),
    decidedAt
  };

  storeData = {
    ...storeData,
    approvals: storeData.approvals.map((a) => (a.id === id ? updated : a))
  };
  emit();

  await persistDoc(COLLECTIONS.approvals, id, updated, OperationType.UPDATE);

  const verb = validStatus === 'APPROVED' ? 'approved' : validStatus === 'REJECTED' ? 'rejected' : 'reopened';
  await logActivity({
    actor,
    action: `${verb} proposal "${existing.title}" (${id})`,
    brand: existing.brand
  });

  // Post-Approval Hook A: Elena Vance Weekly Sprint -> activate sprint & push tasks[] into campaigns store
  if (validStatus === 'APPROVED' && existing.type === 'Weekly sprint') {
    const sprintTasks =
      Array.isArray(existing.tasks) && existing.tasks.length
        ? existing.tasks.map((t) => ({
            ownerAgent: String(t.ownerAgent || existing.agent || 'Elena Vance').slice(0, 80),
            title: String(t.title || '').slice(0, 180),
            channel: String(t.channel || existing.channels?.[0] || 'LinkedIn').slice(0, 40),
            dueDay: String(t.dueDay || 'Wed').slice(0, 20),
            done: false
          }))
        : (existing.deliverables || []).map((d, idx) => ({
            ownerAgent: existing.agent || 'Elena Vance',
            title: String(d).slice(0, 180),
            channel: existing.channels?.[idx % Math.max(existing.channels.length, 1)] || 'LinkedIn',
            dueDay: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][idx % 5],
            done: false
          }));

    const nextSprint = {
      id: 'active-sprint',
      kind: 'sprint',
      sourceApprovalId: existing.id,
      title: existing.title,
      brand: existing.brand,
      ownerAgent: existing.agent || 'Elena Vance',
      objective: existing.objective,
      budget: existing.budget,
      period: 'Active Sprint · Launched by CEO',
      status: 'LAUNCHED',
      tasks: sprintTasks,
      updatedAt: decidedAt
    };

    storeData = {
      ...storeData,
      campaigns: {
        ...storeData.campaigns,
        activeSprint: nextSprint
      }
    };
    emit();

    await persistDoc(COLLECTIONS.campaigns, 'active-sprint', nextSprint, OperationType.WRITE);
    await logActivity({
      actor: 'Elena Vance',
      action: `launched sprint "${existing.title}" with ${sprintTasks.length} tasks in Campaign Studio`,
      brand: existing.brand
    });
  }

  // Post-Approval Hook B: Tariq Haddad Social Campaign -> populate Mon–Fri content calendar in campaigns store
  if (
    validStatus === 'APPROVED' &&
    existing.type === 'Social campaign' &&
    Array.isArray(existing.calendarSlots) &&
    existing.calendarSlots.length
  ) {
    const targetBrand = existing.brand === 'Vescio Sports' ? 'Vescio Sports' : 'Vescio AI';
    const docId = targetBrand === 'Vescio Sports' ? 'calendar-vescio-sports' : 'calendar-vescio-ai';
    const normalizedSlots = existing.calendarSlots.map((slot, idx) => ({
      id: slot.id || `CAL-${Date.now()}-${idx}`,
      day: String(slot.day || 'Mon'),
      timeSlot: String(slot.timeSlot || '09:00'),
      channel: String(slot.channel || 'LinkedIn'),
      title: String(slot.title || 'Scheduled content'),
      hook: String(slot.hook || ''),
      copy: String(slot.copy || ''),
      cta: String(slot.cta || ''),
      visualBrief: String(slot.visualBrief || ''),
      status: 'Approved'
    }));

    storeData = {
      ...storeData,
      campaigns: {
        ...storeData.campaigns,
        calendars: {
          ...storeData.campaigns.calendars,
          [targetBrand]: normalizedSlots
        }
      }
    };
    emit();

    await persistDoc(
      COLLECTIONS.campaigns,
      docId,
      {
        id: docId,
        kind: 'calendar',
        brand: targetBrand,
        sourceApprovalId: existing.id,
        slots: normalizedSlots,
        updatedAt: decidedAt
      },
      OperationType.WRITE
    );
    await logActivity({
      actor: 'Tariq Haddad',
      action: `published ${normalizedSlots.length} approved content slots to the ${targetBrand} calendar`,
      brand: targetBrand
    });
  }

  return updated;
}

export async function toggleSprintTask(index, { actor = 'Georges Khoury' } = {}) {
  const sprint = storeData.campaigns?.activeSprint;
  if (!sprint || !Array.isArray(sprint.tasks) || !sprint.tasks[index]) return null;

  const updatedTasks = sprint.tasks.map((t, i) => (i === index ? { ...t, done: !t.done } : t));
  const nextSprint = {
    ...sprint,
    tasks: updatedTasks,
    updatedAt: new Date().toISOString()
  };

  storeData = {
    ...storeData,
    campaigns: {
      ...storeData.campaigns,
      activeSprint: nextSprint
    }
  };
  emit();

  await persistDoc(COLLECTIONS.campaigns, 'active-sprint', { id: 'active-sprint', kind: 'sprint', ...nextSprint }, OperationType.UPDATE);
  return nextSprint;
}

export async function updateApproval(id, updates, { actor = 'Georges Khoury' } = {}) {
  const existing = storeData.approvals.find((a) => a.id === id);
  if (!existing) throw new Error(`Proposal ${id} not found.`);

  const updated = {
    ...existing,
    title:
      updates.title !== undefined
        ? String(updates.title).trim().slice(0, 160) || existing.title
        : existing.title,
    summary:
      updates.summary !== undefined
        ? String(updates.summary).trim().slice(0, 800) || existing.summary
        : existing.summary,
    objective:
      updates.objective !== undefined
        ? String(updates.objective).trim().slice(0, 500) || existing.objective
        : existing.objective,
    budget:
      updates.budget !== undefined
        ? String(updates.budget).trim().slice(0, 100) || existing.budget
        : existing.budget,
    rationale:
      updates.rationale !== undefined
        ? String(updates.rationale).trim().slice(0, 800) || existing.rationale
        : existing.rationale,
    editNotes:
      updates.editNotes !== undefined
        ? String(updates.editNotes).trim().slice(0, 1000)
        : existing.editNotes || '',
    updatedAt: new Date().toISOString(),
    updatedBy: String(actor)
  };

  storeData = {
    ...storeData,
    approvals: storeData.approvals.map((a) => (a.id === id ? updated : a))
  };
  emit();

  await persistDoc(COLLECTIONS.approvals, id, updated, OperationType.UPDATE);
  await logActivity({
    actor,
    action: `updated proposal "${updated.title}" (${id})`,
    brand: updated.brand
  });
  return updated;
}

export async function createApprovalBrief({ brand, goal, context, actor = 'Georges Khoury' }) {
  return submitAgentProposal(
    {
      brand,
      title: goal,
      type: 'Weekly sprint',
      agent: 'Elena Vance',
      initials: 'EV',
      tone: '',
      summary: context || `Executive brief submitted by ${actor} targeting ${brand} pipeline growth.`,
      objective: goal,
      budget: 'TBD · CEO review',
      channels: brand === 'Vescio Sports' ? ['LinkedIn', 'Instagram'] : ['LinkedIn', 'Email'],
      deliverables: ['Sprint brief & messaging angle', 'Target account list', 'Channel asset drafts'],
      rationale: `Submitted directly from Executive Command Center by ${actor}.`
    },
    { actor }
  );
}

export async function updateAIEmployee(id, updates, { actor = 'Georges Khoury' } = {}) {
  const existing = storeData.aiEmployees.find((e) => e.id === id);
  if (!existing) throw new Error(`AI employee ${id} not found.`);

  const permissions = Array.isArray(updates.permissions)
    ? updates.permissions.map((p) => String(p).trim()).filter(Boolean).slice(0, 8)
    : existing.permissions;

  const status = updates.status === 'PAUSED' ? 'PAUSED' : 'ACTIVE';

  const updated = {
    ...existing,
    role: String(updates.role || existing.role).trim().slice(0, 120),
    mandate: String(updates.mandate || existing.mandate).trim().slice(0, 500),
    kpi: String(updates.kpi || existing.kpi).trim().slice(0, 120),
    bias: String(updates.bias || existing.bias).trim().slice(0, 120),
    permissions: permissions.length ? permissions : existing.permissions,
    status,
    updatedAt: new Date().toISOString(),
    updatedBy: String(actor)
  };

  storeData = {
    ...storeData,
    aiEmployees: storeData.aiEmployees.map((e) => (e.id === id ? updated : e))
  };
  emit();

  await persistDoc(COLLECTIONS.aiEmployees, id, updated, OperationType.UPDATE);
  await logActivity({
    actor,
    action: `updated AI identity for ${updated.name} (${updated.status})`,
    brand: 'All Brands'
  });
  return updated;
}

export async function updateBrandBrain(id, updates, { actor = 'Georges Khoury' } = {}) {
  const existing = storeData.brands.find((b) => b.id === id);
  if (!existing) throw new Error(`Brand brain ${id} not found.`);

  const products = Array.isArray(updates.products)
    ? updates.products.map((p) => String(p).trim()).filter(Boolean).slice(0, 12)
    : existing.products;

  const pricingTiers = Array.isArray(updates.pricingTiers)
    ? updates.pricingTiers.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
    : existing.pricingTiers;

  const updated = {
    ...existing,
    description:
      updates.description !== undefined
        ? String(updates.description).trim().slice(0, 400) || existing.description
        : existing.description,
    products: products.length ? products : existing.products,
    icp: String(updates.icp || existing.icp).trim().slice(0, 220),
    tone: String(updates.tone || existing.tone).trim().slice(0, 180),
    pricingTiers: pricingTiers.length ? pricingTiers : existing.pricingTiers,
    updatedAt: new Date().toISOString(),
    updatedBy: String(actor)
  };

  storeData = {
    ...storeData,
    brands: storeData.brands.map((b) => (b.id === id ? updated : b))
  };
  emit();

  await persistDoc(COLLECTIONS.brands, id, updated, OperationType.UPDATE);
  await logActivity({
    actor,
    action: `updated Brand Brain for ${updated.name}`,
    brand: updated.name
  });
  return updated;
}

export function evaluateLeadSla(lead, nowMs = Date.now()) {
  if (!lead || lead.stage === 'Won' || lead.stage === 'Lost') {
    return { isBreach: false, status: 'CLOSED', hoursSinceTouch: 0, hoursOverdue: 0 };
  }
  const highPriority =
    Number(lead.score) >= 80 ||
    ['AI Qualified', 'Demo Scheduled', 'Proposal Sent'].includes(lead.stage);

  if (!highPriority) {
    return { isBreach: false, status: 'STANDARD', hoursSinceTouch: 0, hoursOverdue: 0 };
  }

  const touchedMs = Date.parse(lead.lastTouchedAt || '');
  if (!Number.isFinite(touchedMs)) {
    return { isBreach: true, status: 'SLA_BREACH', hoursSinceTouch: null, hoursOverdue: 24 };
  }

  const hoursSinceTouch = Math.max(0, (nowMs - touchedMs) / (3600 * 1000));
  if (hoursSinceTouch >= 24) {
    return {
      isBreach: true,
      status: 'SLA_BREACH',
      hoursSinceTouch: Math.round(hoursSinceTouch),
      hoursOverdue: Math.max(1, Math.round(hoursSinceTouch - 24))
    };
  }

  return {
    isBreach: false,
    status: 'OK',
    hoursSinceTouch: Math.round(hoursSinceTouch),
    hoursOverdue: 0
  };
}

export function getSlaBreaches(leadsList = storeData.leads, nowMs = Date.now()) {
  return (leadsList || [])
    .map((lead) => ({ lead, ...evaluateLeadSla(lead, nowMs) }))
    .filter((entry) => entry.isBreach)
    .sort((a, b) => (b.hoursOverdue || 0) - (a.hoursOverdue || 0));
}

function formatNowShort(iso) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

async function resolveNudgesForLead(leadId, actor) {
  const openNudges = (storeData.nudges || []).filter((n) => n.leadId === leadId && n.status === 'OPEN');
  if (!openNudges.length) return;
  const nowIso = new Date().toISOString();
  const updatedList = storeData.nudges.map((n) =>
    n.leadId === leadId && n.status === 'OPEN'
      ? { ...n, status: 'RESOLVED', resolvedBy: String(actor || ''), resolvedAt: nowIso }
      : n
  );
  storeData = { ...storeData, nudges: updatedList };
  emit();
  for (const nudge of openNudges) {
    await persistDoc(
      COLLECTIONS.nudges,
      nudge.id,
      { ...nudge, status: 'RESOLVED', resolvedBy: String(actor || ''), resolvedAt: nowIso },
      OperationType.UPDATE
    );
  }
}

export async function createLead(
  { company, contact, brand, product, value = 25000, owner = 'GK', ownerUid = '', rep = 'Unassigned' },
  { actor = 'Georges Khoury' } = {}
) {
  const cleanCompany = String(company || '').trim().slice(0, 120);
  const cleanContact = String(contact || '').trim().slice(0, 120);
  if (!cleanCompany || !cleanContact) {
    throw new Error('Company and decision-maker are required.');
  }

  const cleanBrand = brand === 'Vescio Sports' ? 'Vescio Sports' : 'Vescio AI';
  const cleanProduct = String(product || 'Vescio Nexus').trim().slice(0, 80);
  const numericValue = Number.isFinite(Number(value)) && Number(value) > 0 ? Math.round(Number(value)) : 25000;
  const id = `DL-${2050 + storeData.leads.length + Math.floor(Math.random() * 50)}`;
  const nowIso = new Date().toISOString();
  const initials =
    cleanCompany
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'NL';

  const contactName = cleanContact.includes(',') ? cleanContact.split(',')[0].trim() : cleanContact;
  const contactTitle = cleanContact.includes(',')
    ? cleanContact.split(',').slice(1).join(',').trim()
    : 'Decision Maker';

  const lead = {
    id,
    company: cleanCompany,
    initials,
    contact: contactName,
    title: contactTitle || 'Decision Maker',
    email: 'contact@example',
    phone: '—',
    brand: cleanBrand,
    product: cleanProduct,
    score: 72,
    stage: 'New Lead',
    value: numericValue,
    owner: String(owner || 'GK').slice(0, 4).toUpperCase(),
    ownerUid: String(ownerUid || ''),
    rep: String(rep || actor).slice(0, 80),
    time: 'Just now',
    nextFollowUpDate: '',
    followUpTask: '',
    source: 'Captured in Growth OS',
    pain: 'Discovery scheduled — capture operational priorities on first call.',
    last: `Added by ${actor}.`,
    slaRisk: false,
    lastTouchedAt: nowIso,
    battlecard: null,
    outreachDraft: null,
    proposals: [],
    createdAt: nowIso,
    timeline: [['Lead captured', `Added by ${actor} for ${cleanProduct}.`, formatNowShort(nowIso)]]
  };

  storeData = {
    ...storeData,
    leads: [lead, ...storeData.leads]
  };
  emit();

  await persistDoc(COLLECTIONS.leads, id, lead, OperationType.CREATE);
  await logActivity({
    actor,
    action: `added lead ${cleanCompany} (${cleanProduct})`,
    brand: cleanBrand
  });
  return lead;
}

export async function moveLeadStage(leadId, newStage, { actor = 'Georges Khoury', user = null } = {}) {
  if (!PIPELINE_STAGES.includes(newStage)) {
    throw new Error(`Invalid pipeline stage "${newStage}".`);
  }
  const existing = storeData.leads.find((l) => l.id === leadId);
  if (!existing) throw new Error(`Lead ${leadId} not found.`);
  if (user && !canEditLead(user, existing)) {
    throw new Error(`Permission denied: ${existing.company} is assigned to ${existing.rep}.`);
  }

  const nowIso = new Date().toISOString();
  const prevStage = existing.stage;
  const claimedOwnership =
    user && user.role === 'salesman' && isLeadUnassigned(existing)
      ? { owner: user.repCode || existing.owner, ownerUid: user.uid, rep: user.name }
      : {};

  const claimNote = claimedOwnership.rep ? ` and claimed ownership` : '';
  const updated = {
    ...existing,
    ...claimedOwnership,
    stage: newStage,
    slaRisk: false,
    lastTouchedAt: nowIso,
    updatedAt: nowIso,
    last: `Moved from ${prevStage} to ${newStage} by ${actor}.`,
    timeline: [
      ...(existing.timeline || []),
      [
        'Stage updated',
        `${actor} moved deal from ${prevStage} → ${newStage}${claimNote}.`,
        formatNowShort(nowIso)
      ]
    ]
  };

  storeData = {
    ...storeData,
    leads: storeData.leads.map((l) => (l.id === leadId ? updated : l))
  };
  emit();

  await persistDoc(COLLECTIONS.leads, leadId, updated, OperationType.UPDATE);
  await resolveNudgesForLead(leadId, actor);
  await logActivity({
    actor,
    action: `moved ${existing.company} from ${prevStage} to ${newStage}`,
    brand: existing.brand
  });
  return updated;
}

export async function updateLeadDetails(leadId, updates, { actor = 'Georges Khoury', user = null } = {}) {
  const existing = storeData.leads.find((l) => l.id === leadId);
  if (!existing) throw new Error(`Lead ${leadId} not found.`);
  if (user && !canEditLead(user, existing)) {
    throw new Error(`Permission denied: ${existing.company} is assigned to ${existing.rep}.`);
  }

  const nowIso = new Date().toISOString();
  const parsedValue =
    updates.value !== undefined && Number.isFinite(Number(updates.value)) && Number(updates.value) >= 0
      ? Math.round(Number(updates.value))
      : existing.value;
  const nextFollowUpDate =
    updates.nextFollowUpDate !== undefined
      ? String(updates.nextFollowUpDate || '').trim().slice(0, 20)
      : existing.nextFollowUpDate || '';
  const pain =
    updates.pain !== undefined
      ? String(updates.pain || '').trim().slice(0, 600) || existing.pain
      : existing.pain;
  const followUpTask =
    updates.followUpTask !== undefined
      ? String(updates.followUpTask || '').trim().slice(0, 300)
      : existing.followUpTask || '';
  const phone =
    updates.phone !== undefined
      ? String(updates.phone || '').trim().slice(0, 40) || existing.phone
      : existing.phone;

  let owner = existing.owner;
  let rep = existing.rep;
  let ownerUid = existing.ownerUid || '';

  if (updates.repOwnerCode !== undefined || updates.claimLead) {
    if (updates.claimLead && user) {
      owner = user.repCode || existing.owner;
      rep = user.name;
      ownerUid = user.uid;
    } else if (!user || user.role === 'ceo') {
      const targetRep = SALES_REPS.find((r) => r.owner === updates.repOwnerCode);
      if (targetRep) {
        owner = targetRep.owner;
        rep = targetRep.rep;
        ownerUid = targetRep.uid;
      }
    }
  }

  const changeParts = [];
  if (parsedValue !== existing.value) changeParts.push(`value $${parsedValue.toLocaleString('en-US')}`);
  if (nextFollowUpDate !== (existing.nextFollowUpDate || '')) {
    changeParts.push(`follow-up ${nextFollowUpDate || 'cleared'}`);
  }
  if (rep !== existing.rep) changeParts.push(`owner → ${rep}`);
  if (pain !== existing.pain) changeParts.push('pain points updated');
  if (followUpTask !== (existing.followUpTask || '')) changeParts.push('follow-up task updated');

  const summaryLine = changeParts.length
    ? `${actor} updated ${changeParts.join(', ')}.`
    : `${actor} reviewed and saved deal details.`;

  const updated = {
    ...existing,
    value: parsedValue,
    nextFollowUpDate,
    pain,
    followUpTask,
    phone,
    owner,
    rep,
    ownerUid,
    slaRisk: false,
    lastTouchedAt: nowIso,
    updatedAt: nowIso,
    timeline: [
      ...(existing.timeline || []),
      ['Deal updated', summaryLine, formatNowShort(nowIso)]
    ]
  };

  storeData = {
    ...storeData,
    leads: storeData.leads.map((l) => (l.id === leadId ? updated : l))
  };
  emit();

  await persistDoc(COLLECTIONS.leads, leadId, updated, OperationType.UPDATE);
  await resolveNudgesForLead(leadId, actor);
  await logActivity({
    actor,
    action: `updated deal details for ${existing.company}`,
    brand: existing.brand
  });
  return updated;
}

export async function saveLeadOutreachDraft(leadId, draftData, { actor = 'Georges Khoury' } = {}) {
  const existing = storeData.leads.find((l) => l.id === leadId);
  if (!existing) throw new Error(`Lead ${leadId} not found.`);

  const nowIso = new Date().toISOString();
  const draft = {
    whatsappMessage: String(draftData.whatsappMessage || '').trim(),
    emailSubject: String(draftData.emailSubject || '').trim(),
    emailBody: String(draftData.emailBody || '').trim(),
    followUpAngle: String(draftData.followUpAngle || '').trim(),
    languageMode: String(draftData.languageMode || 'English'),
    generatedBy: 'Ziad',
    requestedBy: String(actor),
    generatedAt: nowIso
  };

  const updated = {
    ...existing,
    outreachDraft: draft,
    updatedAt: nowIso
  };

  storeData = {
    ...storeData,
    leads: storeData.leads.map((l) => (l.id === leadId ? updated : l))
  };
  emit();

  await persistDoc(COLLECTIONS.leads, leadId, updated, OperationType.UPDATE);
  await logActivity({
    actor: 'Ziad',
    action: `drafted ${draft.languageMode} WhatsApp & email outreach for ${existing.company}`,
    brand: existing.brand
  });
  return draft;
}

export async function logLeadOutreachSent(
  leadId,
  { channel = 'WhatsApp', messagePreview = '', actor = 'Georges Khoury', user = null } = {}
) {
  const existing = storeData.leads.find((l) => l.id === leadId);
  if (!existing) throw new Error(`Lead ${leadId} not found.`);
  if (user && !canEditLead(user, existing)) {
    throw new Error(`RBAC restricted: Only ${existing.rep} or the CEO can log outreach on ${existing.company}.`);
  }

  const nowIso = new Date().toISOString();
  const preview = String(messagePreview || '').trim().slice(0, 140);
  const claimedOwnership =
    user && user.role === 'salesman' && isLeadUnassigned(existing)
      ? { owner: user.repCode || existing.owner, ownerUid: user.uid, rep: user.name }
      : {};

  const updated = {
    ...existing,
    ...claimedOwnership,
    slaRisk: false,
    lastTouchedAt: nowIso,
    updatedAt: nowIso,
    last: `${channel} outreach launched by ${actor}.`,
    timeline: [
      ...(existing.timeline || []),
      [
        `${channel} outreach launched`,
        `${actor} launched Ziad ${channel} outreach${preview ? `: "${preview}${preview.length >= 140 ? '…' : ''}"` : '.'}`,
        formatNowShort(nowIso)
      ]
    ]
  };

  storeData = {
    ...storeData,
    leads: storeData.leads.map((l) => (l.id === leadId ? updated : l))
  };
  emit();

  await persistDoc(COLLECTIONS.leads, leadId, updated, OperationType.UPDATE);
  await resolveNudgesForLead(leadId, actor);
  await logActivity({
    actor,
    action: `launched ${channel} outreach to ${existing.company} (${existing.contact})`,
    brand: existing.brand
  });
  return updated;
}

export async function saveLeadBattlecard(leadId, battlecardData, { actor = 'Georges Khoury' } = {}) {
  const existing = storeData.leads.find((l) => l.id === leadId);
  if (!existing) throw new Error(`Lead ${leadId} not found.`);

  const nowIso = new Date().toISOString();
  const battlecard = {
    openingHook: String(battlecardData.openingHook || '').trim(),
    topPainPoints: Array.isArray(battlecardData.topPainPoints)
      ? battlecardData.topPainPoints.map((p) => String(p).trim()).filter(Boolean)
      : [],
    recommendedProduct: String(battlecardData.recommendedProduct || existing.product).trim(),
    pricingAnchorUsd: Number.isFinite(Number(battlecardData.pricingAnchorUsd))
      ? Math.round(Number(battlecardData.pricingAnchorUsd))
      : Number(existing.value) || 0,
    likelyObjections: Array.isArray(battlecardData.likelyObjections)
      ? battlecardData.likelyObjections.map((o) => ({
          objection: String(o.objection || '').trim(),
          rebuttal: String(o.rebuttal || '').trim()
        }))
      : [],
    closingGoal: String(battlecardData.closingGoal || '').trim(),
    generatedBy: 'Nadia Mansour',
    requestedBy: String(actor),
    generatedAt: nowIso
  };

  const updated = {
    ...existing,
    battlecard,
    updatedAt: nowIso
  };

  storeData = {
    ...storeData,
    leads: storeData.leads.map((l) => (l.id === leadId ? updated : l))
  };
  emit();

  await persistDoc(COLLECTIONS.leads, leadId, updated, OperationType.UPDATE);
  await logActivity({
    actor: 'Nadia Mansour',
    action: `generated pre-meeting battlecard for ${existing.company}`,
    brand: existing.brand
  });
  return battlecard;
}

export async function applyPostCallUpdate(
  leadId,
  parsed,
  { rawNote = '', actor = 'Omar Farah', user = null } = {}
) {
  const existing = storeData.leads.find((l) => l.id === leadId);
  if (!existing) throw new Error(`Lead ${leadId} not found.`);
  if (user && !canEditLead(user, existing)) {
    throw new Error(`Permission denied: ${existing.company} is assigned to ${existing.rep}.`);
  }

  const nowIso = new Date().toISOString();
  const nextStage = PIPELINE_STAGES.includes(parsed.recommendedStage)
    ? parsed.recommendedStage
    : existing.stage;
  const nextValue =
    Number.isFinite(Number(parsed.estimatedValueUsd)) && Number(parsed.estimatedValueUsd) > 0
      ? Math.round(Number(parsed.estimatedValueUsd))
      : existing.value;
  const nextFollowUpDate = String(parsed.nextFollowUpDate || '').trim().slice(0, 20) || existing.nextFollowUpDate || '';
  const followUpTask = String(parsed.followUpTask || '').trim().slice(0, 300) || existing.followUpTask || '';
  const updatedPain = String(parsed.updatedPainPoints || '').trim().slice(0, 600) || existing.pain;
  const summary = String(parsed.summary || rawNote || '').trim().slice(0, 500);

  const claimedOwnership =
    user && user.role === 'salesman' && isLeadUnassigned(existing)
      ? { owner: user.repCode || existing.owner, ownerUid: user.uid, rep: user.name }
      : {};

  const updated = {
    ...existing,
    ...claimedOwnership,
    stage: nextStage,
    value: nextValue,
    pain: updatedPain,
    nextFollowUpDate,
    followUpTask,
    last: summary || existing.last,
    slaRisk: false,
    lastTouchedAt: nowIso,
    updatedAt: nowIso,
    timeline: [
      ...(existing.timeline || []),
      [
        'Post-call AI log',
        `${actor}: ${summary}${nextStage !== existing.stage ? ` · Stage → ${nextStage}` : ''}${followUpTask ? ` · Next: ${followUpTask}` : ''}`,
        formatNowShort(nowIso)
      ]
    ]
  };

  storeData = {
    ...storeData,
    leads: storeData.leads.map((l) => (l.id === leadId ? updated : l))
  };
  emit();

  await persistDoc(COLLECTIONS.leads, leadId, updated, OperationType.UPDATE);
  await resolveNudgesForLead(leadId, actor);
  await logActivity({
    actor,
    action: `logged AI-parsed post-call update for ${existing.company} (${nextStage})`,
    brand: existing.brand
  });
  return updated;
}

export async function createRepNudge(leadId, { actor = 'Georges Khoury', hoursOverdue = 1 } = {}) {
  const existing = storeData.leads.find((l) => l.id === leadId);
  if (!existing) throw new Error(`Lead ${leadId} not found.`);

  const nowIso = new Date().toISOString();
  const id = `NDG-${Date.now().toString().slice(-6)}`;
  const nudge = {
    id,
    leadId: existing.id,
    company: existing.company,
    product: existing.product,
    brand: existing.brand,
    value: existing.value,
    rep: existing.rep,
    owner: existing.owner,
    ownerUid: existing.ownerUid || '',
    hoursOverdue: Math.max(1, Math.round(Number(hoursOverdue) || 1)),
    message: `CEO reminder: ${existing.company} ($${Number(existing.value || 0).toLocaleString('en-US')}) has breached the 24h follow-up SLA. Log a touchpoint or send a WhatsApp update today.`,
    nudgedBy: String(actor),
    status: 'OPEN',
    createdAt: nowIso
  };

  storeData = {
    ...storeData,
    nudges: [nudge, ...(storeData.nudges || [])]
  };
  emit();

  await persistDoc(COLLECTIONS.nudges, id, nudge, OperationType.CREATE);
  await logActivity({
    actor,
    action: `nudged ${existing.rep} on SLA breach for ${existing.company} (${nudge.hoursOverdue}h overdue)`,
    brand: existing.brand
  });
  return nudge;
}

export async function dismissRepNudge(nudgeId, { actor = 'Omar Farah' } = {}) {
  const existing = (storeData.nudges || []).find((n) => n.id === nudgeId);
  if (!existing) return null;

  const updated = {
    ...existing,
    status: 'ACKNOWLEDGED',
    resolvedBy: String(actor),
    resolvedAt: new Date().toISOString()
  };

  storeData = {
    ...storeData,
    nudges: storeData.nudges.map((n) => (n.id === nudgeId ? updated : n))
  };
  emit();

  await persistDoc(COLLECTIONS.nudges, nudgeId, updated, OperationType.UPDATE);
  return updated;
}

export async function addLeadCallNote(leadId, noteText, { actor = 'Omar Farah' } = {}) {
  const existing = storeData.leads.find((l) => l.id === leadId);
  if (!existing) throw new Error(`Lead ${leadId} not found.`);

  const cleanNote = String(noteText || '').trim().slice(0, 600);
  if (!cleanNote) throw new Error('Call note cannot be empty.');
  const nowIso = new Date().toISOString();

  const updated = {
    ...existing,
    last: cleanNote,
    slaRisk: false,
    lastTouchedAt: nowIso,
    updatedAt: nowIso,
    timeline: [...(existing.timeline || []), ['Field call note', `${actor}: ${cleanNote}`, formatNowShort(nowIso)]]
  };

  storeData = {
    ...storeData,
    leads: storeData.leads.map((l) => (l.id === leadId ? updated : l))
  };
  emit();

  await persistDoc(COLLECTIONS.leads, leadId, updated, OperationType.UPDATE);
  await resolveNudgesForLead(leadId, actor);
  await logActivity({
    actor,
    action: `logged post-call update for ${existing.company}`,
    brand: existing.brand
  });
  return updated;
}

export async function saveLeadProposal(leadId, proposalData, { actor = 'Georges Khoury' } = {}) {
  const existing = storeData.leads.find((l) => l.id === leadId);
  if (!existing) throw new Error(`Lead ${leadId} not found.`);

  const nowIso = new Date().toISOString();
  const formattedTime = new Date(nowIso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });

  const pricingBreakdown = Array.isArray(proposalData.pricingBreakdown)
    ? proposalData.pricingBreakdown.map((row) => ({
        item: String(row.item || 'Line item').trim().slice(0, 140),
        usdAmount: Number.isFinite(Number(row.usdAmount)) ? Math.round(Number(row.usdAmount)) : 0,
        notes: String(row.notes || '').trim().slice(0, 220)
      }))
    : [];

  const totalUsd = pricingBreakdown.reduce((sum, r) => sum + (Number(r.usdAmount) || 0), 0);

  const proposalRecord = {
    id: `PRP-${Date.now().toString().slice(-6)}`,
    leadId: existing.id,
    company: existing.company,
    contact: existing.contact,
    contactTitle: existing.title,
    brand: existing.brand,
    product: existing.product,
    preparedBy: 'Nadia Mansour',
    requestedBy: String(actor),
    createdAt: nowIso,
    proposalTitle: String(proposalData.proposalTitle || `${existing.product} Commercial Proposal`).trim().slice(0, 180),
    executiveSummary: String(proposalData.executiveSummary || '').trim(),
    problemStatement: String(proposalData.problemStatement || '').trim(),
    proposedSolution: String(proposalData.proposedSolution || '').trim(),
    deliverables: Array.isArray(proposalData.deliverables)
      ? proposalData.deliverables.map((d) => String(d).trim()).filter(Boolean)
      : [],
    pricingBreakdown,
    totalUsd: totalUsd || Number(existing.value) || 0,
    timelineWeeks: Array.isArray(proposalData.timelineWeeks)
      ? proposalData.timelineWeeks.map((w) => String(w).trim()).filter(Boolean)
      : [],
    nextSteps: String(proposalData.nextSteps || '').trim()
  };

  const existingProposals = Array.isArray(existing.proposals) ? existing.proposals : [];
  const updated = {
    ...existing,
    proposals: [proposalRecord, ...existingProposals],
    slaRisk: false,
    lastTouchedAt: nowIso,
    updatedAt: nowIso,
    timeline: [
      ...(existing.timeline || []),
      [
        'AI Proposal generated',
        `Nadia Mansour built "${proposalRecord.proposalTitle}" (${proposalRecord.id}) — $${proposalRecord.totalUsd.toLocaleString('en-US')}.`,
        formattedTime
      ]
    ]
  };

  storeData = {
    ...storeData,
    leads: storeData.leads.map((l) => (l.id === leadId ? updated : l))
  };
  emit();

  await persistDoc(COLLECTIONS.leads, leadId, updated, OperationType.UPDATE);
  await logActivity({
    actor: 'Nadia Mansour',
    action: `generated branded proposal "${proposalRecord.proposalTitle}" for ${existing.company}`,
    brand: existing.brand
  });

  return proposalRecord;
}

export async function bulkImportLeads(
  scoredItems,
  { repOwnerCode = 'UN', actor = 'Georges Khoury', user = null } = {}
) {
  const items = Array.isArray(scoredItems) ? scoredItems.filter(Boolean) : [];
  if (!items.length) {
    throw new Error('Select at least one lead to push to CRM.');
  }

  let owner = 'UN';
  let rep = 'Unassigned';
  let ownerUid = '';

  if (user && user.role === 'salesman') {
    if (repOwnerCode && repOwnerCode !== 'UN') {
      owner = user.repCode || 'SR';
      rep = user.name || actor;
      ownerUid = user.uid || '';
    }
  } else {
    const matchedRep = SALES_REPS.find((r) => r.owner === repOwnerCode);
    if (matchedRep) {
      owner = matchedRep.owner;
      rep = matchedRep.rep;
      ownerUid = matchedRep.uid;
    }
  }

  const nowIso = new Date().toISOString();
  const shortTime = formatNowShort(nowIso);
  const createdLeads = [];
  let tierACount = 0;
  let tierBCount = 0;
  let tierCCount = 0;

  items.forEach((item, idx) => {
    const cleanCompany = String(item.company || '').trim().slice(0, 120);
    if (!cleanCompany) return;

    const cleanBrand = item.recommendedBrand === 'Vescio Sports' ? 'Vescio Sports' : 'Vescio AI';
    const cleanProduct = String(item.recommendedProduct || (cleanBrand === 'Vescio Sports' ? 'Vescio Vector' : 'Vescio Nexus'))
      .trim()
      .slice(0, 80);
    const tier = ['A', 'B', 'C'].includes(String(item.tier || '').toUpperCase())
      ? String(item.tier).toUpperCase()
      : 'B';
    if (tier === 'A') tierACount += 1;
    else if (tier === 'B') tierBCount += 1;
    else tierCCount += 1;

    const scoreNum = Math.min(100, Math.max(1, Math.round(Number(item.score) || (tier === 'A' ? 88 : tier === 'B' ? 74 : 55))));
    const stage = tier === 'A' || tier === 'B' ? 'AI Qualified' : 'New Lead';
    const valueNum =
      Number.isFinite(Number(item.estimatedValueUsd)) && Number(item.estimatedValueUsd) > 0
        ? Math.round(Number(item.estimatedValueUsd))
        : 25000;

    const initials =
      cleanCompany
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'ML';

    const id = `DL-${2100 + storeData.leads.length + idx + Math.floor(Math.random() * 400)}`;
    const contactName = String(item.contact || '').trim().slice(0, 100) || 'Operations Lead';
    const contactTitle = String(item.title || '').trim().slice(0, 100) || (item.industry ? `${item.industry} Leadership` : 'Decision Maker');
    const painHypothesis = String(item.painHypothesis || item.notes || 'Operational consolidation opportunity identified by Maya Lin.').trim().slice(0, 500);
    const fitRationale = String(item.fitRationale || `Scored Tier ${tier} (${scoreNum}/100) for ${cleanProduct}.`).trim().slice(0, 400);

    const lead = {
      id,
      company: cleanCompany,
      initials,
      contact: contactName,
      title: contactTitle,
      email: String(item.email || '—').trim().slice(0, 120) || '—',
      phone: String(item.phone || '—').trim().slice(0, 40) || '—',
      brand: cleanBrand,
      product: cleanProduct,
      score: scoreNum,
      tier,
      stage,
      value: valueNum,
      owner,
      ownerUid,
      rep,
      time: 'Imported · Maya Lin',
      nextFollowUpDate: '',
      followUpTask: tier === 'A' ? `Priority outreach for ${cleanProduct}` : `Review ${cleanProduct} fit`,
      source: item.city ? `Maya Import · ${String(item.city).slice(0, 40)}` : 'Maya Lin Import',
      pain: painHypothesis,
      last: `Tier ${tier} (${scoreNum}/100): ${fitRationale}`,
      slaRisk: false,
      lastTouchedAt: nowIso,
      battlecard: null,
      outreachDraft: null,
      proposals: [],
      createdAt: nowIso,
      timeline: [
        [
          'Maya Lin ICP Score',
          `Tier ${tier} (${scoreNum}/100) · ${cleanProduct} · ${fitRationale}`,
          shortTime
        ]
      ]
    };

    createdLeads.push(lead);
  });

  if (!createdLeads.length) {
    throw new Error('No valid leads were found in the selection.');
  }

  storeData = {
    ...storeData,
    leads: [...createdLeads, ...storeData.leads]
  };
  emit();

  for (const lead of createdLeads) {
    await persistDoc(COLLECTIONS.leads, lead.id, lead, OperationType.CREATE);
  }

  const tierParts = [
    tierACount ? `${tierACount} Tier A` : '',
    tierBCount ? `${tierBCount} Tier B` : '',
    tierCCount ? `${tierCCount} Tier C` : ''
  ]
    .filter(Boolean)
    .join(', ');

  const uniqueBrands = [...new Set(createdLeads.map((l) => l.brand))];
  await logActivity({
    actor: 'Maya Lin',
    action: `imported ${createdLeads.length} scored leads (${tierParts}) assigned to ${rep} via ${actor}`,
    brand: uniqueBrands.length === 1 ? uniqueBrands[0] : 'All Brands'
  });

  return createdLeads;
}

export function computePerformanceAnalytics(brandFilter = 'All Brands') {
  const leadsList =
    brandFilter === 'All Brands'
      ? storeData.leads
      : storeData.leads.filter((l) => l.brand === brandFilter);

  const stageBreakdown = PIPELINE_STAGES.map((stage) => {
    const matching = leadsList.filter((l) => l.stage === stage);
    const totalUsd = matching.reduce((sum, l) => sum + (Number(l.value) || 0), 0);
    return { stage, count: matching.length, totalUsd };
  });

  const openDeals = leadsList.filter((l) => l.stage !== 'Won' && l.stage !== 'Lost');
  const wonDeals = leadsList.filter((l) => l.stage === 'Won');
  const lostDeals = leadsList.filter((l) => l.stage === 'Lost');
  const totalOpenPipeline = openDeals.reduce((sum, l) => sum + (Number(l.value) || 0), 0);
  const totalWonUsd = wonDeals.reduce((sum, l) => sum + (Number(l.value) || 0), 0);
  const closedTotal = wonDeals.length + lostDeals.length;
  const overallWinRatePct = leadsList.length
    ? Number(((wonDeals.length / Math.max(closedTotal, leadsList.length)) * 100).toFixed(1))
    : 0;

  const slaBreaches = getSlaBreaches(leadsList);

  const brandSplit = ['Vescio AI', 'Vescio Sports'].map((bName) => {
    const bLeads = storeData.leads.filter((l) => l.brand === bName);
    const bOpen = bLeads.filter((l) => l.stage !== 'Won' && l.stage !== 'Lost');
    const bWon = bLeads.filter((l) => l.stage === 'Won');
    return {
      brand: bName,
      totalLeads: bLeads.length,
      openDeals: bOpen.length,
      openPipelineUsd: bOpen.reduce((s, l) => s + (Number(l.value) || 0), 0),
      wonUsd: bWon.reduce((s, l) => s + (Number(l.value) || 0), 0),
      slaBreaches: getSlaBreaches(bLeads).length
    };
  });

  const repMap = new Map();
  for (const r of SALES_REPS) {
    if (r.owner === 'UN') continue;
    repMap.set(r.rep, {
      owner: r.owner,
      rep: r.rep,
      openDeals: 0,
      openPipelineUsd: 0,
      closedWonUsd: 0,
      wonCount: 0,
      totalDeals: 0,
      winRatePct: 0,
      slaBreaches: 0
    });
  }

  for (const l of leadsList) {
    const repName = l.rep && l.rep !== 'Unassigned' ? l.rep : null;
    if (!repName) continue;
    if (!repMap.has(repName)) {
      repMap.set(repName, {
        owner: l.owner || 'SR',
        rep: repName,
        openDeals: 0,
        openPipelineUsd: 0,
        closedWonUsd: 0,
        wonCount: 0,
        totalDeals: 0,
        winRatePct: 0,
        slaBreaches: 0
      });
    }
    const row = repMap.get(repName);
    row.totalDeals += 1;
    const val = Number(l.value) || 0;
    if (l.stage === 'Won') {
      row.wonCount += 1;
      row.closedWonUsd += val;
    } else if (l.stage !== 'Lost') {
      row.openDeals += 1;
      row.openPipelineUsd += val;
    }
    if (evaluateLeadSla(l).isBreach) {
      row.slaBreaches += 1;
    }
  }

  const repLeaderboard = [...repMap.values()]
    .map((r) => ({
      ...r,
      winRatePct: r.totalDeals ? Number(((r.wonCount / r.totalDeals) * 100).toFixed(1)) : 0
    }))
    .filter((r) => r.totalDeals > 0 || ['OF', 'SK', 'MK'].includes(r.owner))
    .sort((a, b) => b.openPipelineUsd + b.closedWonUsd - (a.openPipelineUsd + a.closedWonUsd));

  const approvals =
    brandFilter === 'All Brands'
      ? storeData.approvals
      : storeData.approvals.filter((a) => a.brand === brandFilter);

  return {
    brandFilter,
    totalLeads: leadsList.length,
    openDealsCount: openDeals.length,
    wonDealsCount: wonDeals.length,
    lostDealsCount: lostDeals.length,
    totalOpenPipeline,
    totalWonUsd,
    overallWinRatePct,
    stageBreakdown,
    brandSplit,
    repLeaderboard,
    slaBreaches: slaBreaches.map((b) => ({
      id: b.lead.id,
      company: b.lead.company,
      brand: b.lead.brand,
      rep: b.lead.rep,
      stage: b.lead.stage,
      value: b.lead.value,
      score: b.lead.score,
      hoursOverdue: b.hoursOverdue
    })),
    pendingApprovalsCount: approvals.filter((a) => (a.status || 'PENDING') === 'PENDING').length,
    approvedApprovalsCount: approvals.filter((a) => a.status === 'APPROVED').length,
    rejectedApprovalsCount: approvals.filter((a) => a.status === 'REJECTED').length
  };
}

export function resetLocalDemoStore() {
  const seeded = defaultSnapshot();
  saveLocalSnapshot(seeded);
  storeData = {
    mode: 'local',
    ready: true,
    syncError: null,
    ...seeded
  };
  emit();
}
