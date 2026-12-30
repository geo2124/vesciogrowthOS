import { PIPELINE_STAGES, SALES_REPS } from './js/seed.js';
import {
  initFirebase,
  getFirebaseState,
  saveFirebaseConfig,
  clearFirebaseConfig
} from './js/firebase.js';
import {
  initStore,
  teardownStore,
  subscribeStore,
  getStoreState,
  evaluateLeadSla,
  getSlaBreaches,
  decideApproval,
  updateApproval,
  toggleSprintTask,
  updateAIEmployee,
  updateBrandBrain,
  createLead,
  moveLeadStage,
  updateLeadDetails,
  logLeadOutreachSent,
  applyPostCallUpdate,
  createRepNudge,
  dismissRepNudge,
  bulkImportLeads,
  computePerformanceAnalytics,
  resetLocalDemoStore
} from './js/store.js';
import {
  initAuth,
  subscribeAuth,
  getAuthState,
  isRouteAllowed,
  getDefaultRoute,
  canPerformCeoAction,
  canEditLead,
  isLeadUnassigned,
  signInWithEmailPassword,
  signInDemoUser,
  signOutUser,
  clearAuthError,
  renderSignInGate
} from './js/auth.js';
import {
  runElenaSprintPlanner,
  runTariqContentCalendar,
  runNadiaProposalBuilder,
  runZiadOutreachDraft,
  runNadiaBattlecard,
  runPostCallParser,
  parseRawLeadImport,
  runMayaLeadScorer,
  runDavidPerformanceAudit,
  submitDavidPivotToApprovals
} from './js/agents.js';

const LBP_RATE = 89500;
const CALENDAR_DAYS = [
  ['Mon', 'MON 30'],
  ['Tue', 'TUE 01'],
  ['Wed', 'WED 02'],
  ['Thu', 'THU 03'],
  ['Fri', 'FRI 04']
];
const CALENDAR_TIMES = ['09:00', '12:00', '15:00'];

const svgPaths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  inbox: '<path d="M4 4h16v13h-5l-2 3h-2l-2-3H4z"/><path d="M4 12h4l2 3h4l2-3h4"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  megaphone: '<path d="m3 11 18-5v12L3 14z"/><path d="M11.6 16.4 13 21H9l-2-6"/><path d="M5 10v5"/>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trend: '<path d="m3 17 6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  dollar: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  warning: '<path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0z"/><path d="M12 9v4m0 4h.01"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  close: '<path d="m18 6-12 12M6 6l12 12"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  message: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  external: '<path d="M15 3h6v6M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  sparkle: '<path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/><path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1z"/>',
  filter: '<path d="M4 7h16M7 12h10m-7 5h4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  chart: '<path d="M3 3v18h18"/><rect x="7" y="10" width="3" height="7" rx="1"/><rect x="12" y="6" width="3" height="11" rx="1"/><rect x="17" y="13" width="3" height="4" rx="1"/>'
};

const icon = (name, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svgPaths[name] || svgPaths.grid}</svg>`;

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const VALID_TONES = new Set(['', 'coral', 'green', 'violet', 'ochre']);
const safeTone = (tone) => (VALID_TONES.has(tone) ? tone : '');

const VALID_SEVERITIES = new Set(['', 'red', 'blue']);
const safeSeverity = (sev) => (VALID_SEVERITIES.has(sev) ? sev : '');

const channelTone = (channel) => {
  const c = String(channel || '').toLowerCase();
  if (c === 'email') return 'green';
  if (c === 'whatsapp') return 'gold';
  if (c === 'instagram') return 'coral';
  return 'blue';
};

const routeInfo = {
  '/': 'Command Center',
  '/approvals': 'Approval Queue',
  '/team': 'AI Department',
  '/campaigns': 'Campaign Studio',
  '/crm': 'CRM Pipeline',
  '/field': 'Field Portal'
};

const allNavItems = [
  ['/', 'grid', 'Command Center'],
  ['/approvals', 'inbox', 'Approvals'],
  ['/team', 'users', 'AI Department'],
  ['/campaigns', 'megaphone', 'Campaign Studio'],
  ['/crm', 'briefcase', 'CRM Pipeline'],
  ['/field', 'phone', 'Field Portal']
];

const state = {
  view: routeInfo[location.pathname] ? location.pathname : '/',
  brand: 'All Brands',
  crmMode: 'kanban',
  search: '',
  approvalBrandFilter: 'All brands',
  approvalTypeFilter: 'All proposal types',
  approvalStatusFilter: 'PENDING',
  selectedLead: null,
  selectedApproval: null,
  selectedAgentId: null,
  selectedBrandId: null,
  selectedCalendarSlot: null,
  selectedProposal: null,
  showLbpPricing: true,
  modal: null,
  modalError: '',
  aiBusy: null, // { kind: 'elena' | 'tariq' | 'nadia' | 'ziad' | 'battlecard' | 'postcall' | 'pdf' | 'maya' | 'david', targetId?: string, label: string }
  briefDraft: { brand: '', product: '', goal: '', budget: '', context: '' },
  calendarDraft: { brand: '', languageMode: 'Bilingual EN/AR', theme: '' },
  ziadLang: 'English',
  ziadMessageEdits: {},
  fieldFocusLeadId: '',
  note: '',
  noteLeadId: '',
  postCallPreview: null,
  postCallApplied: null,
  dragLeadId: null,
  mayaImport: {
    rawText: '',
    fileName: '',
    parsed: [],
    truncated: false,
    totalDetected: 0,
    scored: null,
    selectedMap: {},
    repOwnerCode: 'UN',
    progressText: ''
  },
  davidAudit: null,
  davidPivotSent: false,
  toast: '',
  brandCampaignTab: 'Vescio AI'
};

const app = document.getElementById('app');

const money = (n) => {
  const num = Number(n) || 0;
  return `$${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
};

const fullCurrency = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(n) || 0);

const formatLbp = (usd) => `${Math.round((Number(usd) || 0) * LBP_RATE).toLocaleString('en-US')} LBP`;

const formatTimestamp = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
};

let toastTimer = null;
function notify(message) {
  state.toast = message;
  render();
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (state.toast === message) {
      state.toast = '';
      render();
    }
  }, 3600);
}

let html2pdfLoader = null;
function loadHtml2Pdf() {
  if (typeof window !== 'undefined' && typeof window.html2pdf === 'function') {
    return Promise.resolve(window.html2pdf);
  }
  if (html2pdfLoader) return html2pdfLoader;
  html2pdfLoader = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
    script.async = true;
    script.onload = () => {
      if (typeof window.html2pdf === 'function') resolve(window.html2pdf);
      else reject(new Error('html2pdf failed to register.'));
    };
    script.onerror = () => reject(new Error('Unable to load html2pdf library.'));
    document.head.appendChild(script);
  });
  return html2pdfLoader;
}

function enforceRouteAccess(targetPath, { silent = false } = {}) {
  const { user } = getAuthState();
  const normalized = routeInfo[targetPath] ? targetPath : '/';
  if (!user) return normalized;
  if (isRouteAllowed(user, normalized)) return normalized;
  const fallback = getDefaultRoute(user);
  if (location.pathname !== fallback) {
    history.replaceState({}, '', fallback);
  }
  if (!silent && ['/approvals', '/team', '/campaigns'].includes(normalized)) {
    notify(`Restricted area: ${user.name} (${user.role}) only has access to CRM Pipeline and Field Portal.`);
  }
  return fallback;
}

function goto(path) {
  const allowedPath = enforceRouteAccess(path);
  state.view = allowedPath;
  state.modal = null;
  state.modalError = '';
  state.selectedLead = null;
  state.selectedApproval = null;
  state.selectedAgentId = null;
  state.selectedBrandId = null;
  state.selectedCalendarSlot = null;
  state.selectedProposal = null;
  if (location.pathname !== allowedPath) {
    history.pushState({}, '', allowedPath);
  }
  window.scrollTo(0, 0);
  render();
}

window.addEventListener('popstate', () => {
  const nextPath = routeInfo[location.pathname] ? location.pathname : '/';
  state.view = enforceRouteAccess(nextPath);
  render();
});

function visibleNavItems(user) {
  if (!user) return [];
  return allNavItems.filter(([path]) => isRouteAllowed(user, path));
}

function allPendingApprovals() {
  return getStoreState().approvals.filter((a) => (a.status || 'PENDING') === 'PENDING');
}

function brandMatches(itemBrand, activeBrand = state.brand) {
  if (activeBrand === 'All Brands') return true;
  return itemBrand === activeBrand;
}

function brandFilteredLeads() {
  return getStoreState().leads.filter((l) => brandMatches(l.brand));
}

function brandFilteredApprovals() {
  return getStoreState().approvals.filter((a) => brandMatches(a.brand));
}

function brandFilteredAlerts() {
  return getStoreState().alerts.filter((al) => brandMatches(al.brand));
}

function brandFilteredActivities() {
  return getStoreState().activities.filter(
    (ac) => state.brand === 'All Brands' || ac.brand === 'All Brands' || ac.brand === state.brand
  );
}

function filteredLeadsForCrm() {
  const query = state.search.trim().toLowerCase();
  return brandFilteredLeads().filter((l) => {
    if (!query) return true;
    return `${l.company} ${l.contact} ${l.product} ${l.rep}`.toLowerCase().includes(query);
  });
}

function filteredApprovalsForQueue() {
  return getStoreState().approvals.filter((a) => {
    const status = a.status || 'PENDING';
    const matchesStatus = state.approvalStatusFilter === 'ALL' || status === state.approvalStatusFilter;
    const matchesBrand = state.approvalBrandFilter === 'All brands' || a.brand === state.approvalBrandFilter;
    const matchesType = state.approvalTypeFilter === 'All proposal types' || a.type === state.approvalTypeFilter;
    return matchesStatus && matchesBrand && matchesType;
  });
}

function brandSwitch() {
  return `<div class="brand-switch" role="group" aria-label="Brand filter">${['All Brands', 'Vescio AI', 'Vescio Sports']
    .map(
      (b) =>
        `<button class="brand-pill ${state.brand === b ? 'active' : ''}" data-brand="${esc(b)}">${
          b === 'Vescio AI' ? '<i class="brand-pip"></i>' : b === 'Vescio Sports' ? '<i class="brand-pip sports"></i>' : ''
        }${esc(b)}</button>`
    )
    .join('')}</div>`;
}

function sidebar(user) {
  const items = visibleNavItems(user);
  const fb = getFirebaseState();
  const isCeo = canPerformCeoAction(user);
  const isFirebase = fb.mode === 'firebase';
  const pendingCount = allPendingApprovals().length;

  return `<aside class="sidebar">
    <div class="brand-lockup">
      <div class="logo-crop">
        <img class="brand-logo" src="/assets/images/vescio-logo-cropped.webp" alt="Vescio AI" />
      </div>
    </div>
    <button class="workspace-select" data-toast="${esc(`Current workspace: Vescio Growth OS · ${isFirebase ? 'Firebase Live' : 'Local Persistence Mode'}`)}" aria-label="Current workspace: Vescio Growth OS">
      <span class="workspace-avatar">${icon('grid', 13)}</span>
      <span class="workspace-copy">
        <strong>Vescio Growth OS</strong>
        <small>${isCeo ? 'Executive workspace' : 'Field sales workspace'}</small>
      </span>
      <span class="workspace-chevron">${icon('chevron', 13)}</span>
    </button>
    <div class="workspace-label">Operate</div>
    <nav class="nav-list" aria-label="Workspace navigation">
      ${items
        .map(
          ([path, ico, label]) =>
            `<button class="nav-item ${state.view === path ? 'active' : ''}" data-route="${esc(path)}">${icon(ico)}<span>${esc(label)}</span>${
              path === '/approvals' ? `<span class="nav-count">${pendingCount}</span>` : ''
            }</button>`
        )
        .join('')}
    </nav>
    <div class="sidebar-spacer"></div>
    ${
      isCeo
        ? `<div class="workspace-label">Manage</div>
           <button class="nav-item" data-route="/campaigns">${icon('target')}<span>Brand guardrails</span></button>
           <button class="nav-item" data-modal="firebase-config">${icon('dots')}<span>Firebase & Storage</span></button>
           <div class="sidebar-status-row">
             <button class="connect-badge ${isFirebase ? 'live' : ''}" data-modal="firebase-config" aria-label="Configure Firebase connection">
               <span class="connect-dot"></span>
               <span>${isFirebase ? `Firebase · ${esc(fb.config?.projectId || 'Live')}` : 'Connect Firebase'}</span>
             </button>
           </div>`
        : ''
    }
    <div class="sidebar-footer">
      <span class="user-avatar">${esc(user.initials)}</span>
      <div class="user-meta">
        <div class="user-name">${esc(user.name)}</div>
        <div class="user-role">${esc(user.roleLabel)}</div>
      </div>
      <button class="sidebar-signout" data-action="sign-out" title="Switch role or sign out">Sign out</button>
    </div>
  </aside>`;
}

function topbar(user) {
  const isCeo = canPerformCeoAction(user);
  const pendingCount = allPendingApprovals().length;
  return `<header class="topbar">
    <div class="topbar-left">
      <button class="icon-button mobile-menu" data-toast="Use the bottom navigation to switch workspaces" aria-label="Menu">${icon('menu')}</button>
      <div class="crumb">Vescio OS <span style="padding:0 7px;color:#c4cad3">/</span><strong>${esc(routeInfo[state.view] || 'Workspace')}</strong></div>
    </div>
    <div class="topbar-right">
      <span class="topbar-date">Monday, June 30</span>
      <span class="topbar-separator"></span>
      ${
        isCeo
          ? `<button class="icon-button" data-route="/approvals" aria-label="Pending approvals">${icon('bell')}${
              pendingCount > 0 ? '<span class="notif-dot"></span>' : ''
            }</button>`
          : ''
      }
      <button class="icon-button" data-action="sign-out" title="Sign out / Switch role" aria-label="Sign out">
        <span class="user-avatar topbar-avatar">${esc(user.initials)}</span>
      </button>
    </div>
  </header>`;
}

function mobileNav(user) {
  const items = visibleNavItems(user);
  const isSalesman = user.role === 'salesman';
  return `<nav class="mobile-nav ${isSalesman ? 'salesman-nav' : ''}" aria-label="Mobile navigation">${items
    .map(
      ([path, ico, label]) =>
        `<button class="${state.view === path ? 'active' : ''}" data-route="${esc(path)}" aria-label="${esc(label)}">${icon(ico)}<span>${esc(
          label
            .replace('Command Center', 'Home')
            .replace('AI Department', 'Team')
            .replace('Campaign Studio', 'Studio')
            .replace('CRM Pipeline', 'CRM')
            .replace('Field Portal', 'Field')
        )}</span></button>`
    )
    .join('')}</nav>`;
}

function pageHead(title, sub, eyebrow = 'OPERATIONS', actions = '') {
  return `<div class="page-head"><div><div class="eyebrow">${esc(eyebrow)}</div><h1 class="page-title">${esc(title)}</h1><div class="page-subtitle">${esc(sub)}</div></div><div class="head-actions">${actions}</div></div>`;
}

function kpi(label, value, foot, ico, deltaClass = 'positive') {
  const [highlight = '', rest = ''] = String(foot).split('|');
  const safeDelta = deltaClass === 'warning' ? 'warning' : 'positive';
  return `<div class="kpi-card"><div class="kpi-head"><span>${esc(label)}</span><span class="kpi-icon">${icon(ico)}</span></div><div class="kpi-value">${esc(value)}</div><div class="kpi-foot"><span class="${safeDelta}">${esc(highlight)}</span>${esc(rest)}</div></div>`;
}

const STAGE_SHORT_LABELS = {
  'New Lead': 'New',
  'AI Qualified': 'AI Qual.',
  Contacted: 'Contacted',
  'Demo Scheduled': 'Demo',
  'Proposal Sent': 'Proposal',
  Negotiation: 'Negotiation',
  Won: 'Won'
};

function renderLivePipelineChart(analytics) {
  const stages = (analytics.stageBreakdown || []).filter((s) => s.stage !== 'Lost');
  const maxUsd = Math.max(...stages.map((s) => s.totalUsd), 25000);
  const scaleMax = Math.ceil(maxUsd / 25000) * 25000;
  const topTick = money(scaleMax);
  const midTick = money(Math.round(scaleMax / 2));

  const svgW = 650;
  const svgH = 158;
  const leftPad = 48;
  const rightPad = 14;
  const topPad = 24;
  const bottomPad = 34;
  const chartW = svgW - leftPad - rightPad;
  const chartH = svgH - topPad - bottomPad;
  const slotW = chartW / Math.max(stages.length, 1);
  const barW = Math.min(54, Math.max(28, slotW * 0.56));

  const barsSvg = stages
    .map((s, i) => {
      const cx = leftPad + slotW * i + slotW / 2;
      const x = cx - barW / 2;
      const rawH = scaleMax > 0 ? (s.totalUsd / scaleMax) * chartH : 0;
      const h = s.totalUsd > 0 ? Math.max(6, rawH) : 2;
      const y = topPad + chartH - h;
      const fill = s.stage === 'Won' ? '#16866e' : s.totalUsd > 0 ? '#00aaa3' : '#dce3ed';
      const label = STAGE_SHORT_LABELS[s.stage] || s.stage;
      const valText = s.totalUsd > 0 ? money(s.totalUsd) : '$0';
      return `<g>
        <title>${esc(s.stage)}: ${s.count} deal${s.count === 1 ? '' : 's'} · ${esc(fullCurrency(s.totalUsd))}</title>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="5" fill="${fill}" opacity="${s.totalUsd > 0 ? '0.9' : '0.6'}"/>
        <text class="chart-val-label" x="${cx.toFixed(1)}" y="${Math.max(12, y - 5).toFixed(1)}" text-anchor="middle">${esc(valText)}</text>
        <text class="chart-label" x="${cx.toFixed(1)}" y="${svgH - 17}" text-anchor="middle">${esc(label)}</text>
        <text class="chart-sub-label" x="${cx.toFixed(1)}" y="${svgH - 4}" text-anchor="middle">${s.count} ${s.count === 1 ? 'deal' : 'deals'}</text>
      </g>`;
    })
    .join('');

  const brandSplitHtml =
    state.brand === 'All Brands' && Array.isArray(analytics.brandSplit) && analytics.brandSplit.length === 2
      ? (() => {
          const ai = analytics.brandSplit[0];
          const sp = analytics.brandSplit[1];
          const sum = Math.max(ai.openPipelineUsd + sp.openPipelineUsd, 1);
          const aiPct = Math.round((ai.openPipelineUsd / sum) * 100);
          const spPct = 100 - aiPct;
          return `<div class="brand-split-wrap">
            <div class="brand-split-meta">
              <span><i class="split-dot ai"></i>Vescio AI: <strong>${esc(fullCurrency(ai.openPipelineUsd))}</strong> (${ai.openDeals} open · ${aiPct}%)</span>
              <span><i class="split-dot sports"></i>Vescio Sports: <strong>${esc(fullCurrency(sp.openPipelineUsd))}</strong> (${sp.openDeals} open · ${spPct}%)</span>
            </div>
            <div class="brand-split-bar" aria-label="Brand open pipeline split">
              <div class="brand-split-seg ai" style="width:${aiPct}%"></div>
              <div class="brand-split-seg sports" style="width:${spPct}%"></div>
            </div>
          </div>`;
        })()
      : '';

  return `<svg class="sparkline pipeline-bars-svg" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Live pipeline value and deal count by stage">
    <line class="chart-grid" x1="${leftPad}" y1="${topPad}" x2="${svgW - rightPad}" y2="${topPad}"/>
    <line class="chart-grid" x1="${leftPad}" y1="${(topPad + chartH / 2).toFixed(1)}" x2="${svgW - rightPad}" y2="${(topPad + chartH / 2).toFixed(1)}"/>
    <line class="chart-grid" x1="${leftPad}" y1="${topPad + chartH}" x2="${svgW - rightPad}" y2="${topPad + chartH}"/>
    <text class="chart-label" x="0" y="${topPad + 3}">${esc(topTick)}</text>
    <text class="chart-label" x="0" y="${(topPad + chartH / 2 + 3).toFixed(1)}">${esc(midTick)}</text>
    <text class="chart-label" x="0" y="${topPad + chartH + 3}">$0</text>
    ${barsSvg}
  </svg>${brandSplitHtml}`;
}

function renderRepLeaderboard(analytics) {
  const rows = analytics.repLeaderboard || [];
  if (!rows.length) {
    return '<div class="empty-state">No rep-assigned opportunities for this brand filter yet.</div>';
  }
  return `<div class="table-wrap leaderboard-table-wrap">
    <table class="data-table">
      <thead>
        <tr>
          <th>Sales Rep</th>
          <th>Open Deals</th>
          <th>Open Pipeline</th>
          <th>Closed Won</th>
          <th>Win Rate</th>
          <th>24h SLA Breaches</th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map(
            (r) => `<tr>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <span class="avatar-chip" style="width:24px;height:24px;font-size:9px">${esc(r.owner)}</span>
                <div>
                  <div class="table-company">${esc(r.rep)}</div>
                  <div class="table-sub">${r.totalDeals} total assigned</div>
                </div>
              </div>
            </td>
            <td><strong>${r.openDeals}</strong></td>
            <td class="table-company">${esc(fullCurrency(r.openPipelineUsd))}</td>
            <td style="color:var(--green);font-weight:700">${esc(fullCurrency(r.closedWonUsd))}</td>
            <td><span class="score ${r.winRatePct >= 20 ? '' : 'medium'}">${esc(r.winRatePct)}%</span></td>
            <td>${
              r.slaBreaches > 0
                ? `<span class="sla-badge">${r.slaBreaches} SLA BREACH${r.slaBreaches > 1 ? 'ES' : ''}</span>`
                : '<span class="stage-pill green">On SLA</span>'
            }</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>
  </div>`;
}

function buildWhatsappUrl(phone, message) {
  const digits = String(phone || '').replace(/\D/g, '');
  const text = encodeURIComponent(String(message || '').trim());
  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`;
}

function getEffectiveZiadMessage(lead) {
  if (!lead) return '';
  if (typeof state.ziadMessageEdits[lead.id] === 'string') {
    return state.ziadMessageEdits[lead.id];
  }
  if (lead.outreachDraft?.whatsappMessage) {
    return lead.outreachDraft.whatsappMessage;
  }
  const firstName = String(lead.contact || 'there').split(' ')[0];
  return `Hi ${firstName} — following up on ${lead.product} for ${lead.company}. Would it be helpful to align on next steps this week?`;
}

function renderZiadOutreachWidget(lead, scope = 'field') {
  if (!lead) return '';
  const draft = lead.outreachDraft || null;
  const msg = getEffectiveZiadMessage(lead);
  const waUrl = buildWhatsappUrl(lead.phone, msg);
  const isBusyThis = state.aiBusy?.kind === 'ziad' && state.aiBusy.targetId === lead.id;
  const isAnyBusy = Boolean(state.aiBusy);
  const activeLang = state.ziadLang === 'Lebanese Arabic' ? 'Lebanese Arabic' : 'English';
  const inputId = `ziadMsg-${scope}-${lead.id}`;

  return `<div class="ziad-box">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
      <div class="toggle-group" role="group" aria-label="Ziad outreach language">
        <button type="button" class="toggle-btn ${activeLang === 'English' ? 'active' : ''}" data-ziad-lang="English" ${isAnyBusy ? 'disabled' : ''}>English</button>
        <button type="button" class="toggle-btn ${activeLang === 'Lebanese Arabic' ? 'active' : ''}" data-ziad-lang="Lebanese Arabic" ${isAnyBusy ? 'disabled' : ''}>Lebanese Arabic</button>
      </div>
      <button type="button" class="btn btn-sm btn-primary" data-draft-ziad="${esc(lead.id)}" ${isAnyBusy ? 'disabled' : ''}>
        ${isBusyThis ? '<span class="ai-spinner"></span> Ziad is drafting…' : `${icon('sparkle', 11)} Draft Outreach with Ziad`}
      </button>
    </div>
    <div>
      <label class="small-note" for="${esc(inputId)}">Editable WhatsApp message (${esc(draft?.languageMode || activeLang)} · ${esc(lead.phone || 'Pick contact in WhatsApp')})</label>
      <textarea class="form-control ziad-msg-input" id="${esc(inputId)}" data-ziad-msg="${esc(lead.id)}" dir="auto">${esc(msg)}</textarea>
    </div>
    <div class="filter-row">
      <a class="btn btn-sm btn-primary" data-launch-whatsapp="${esc(lead.id)}" href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer">
        ${icon('send', 12)} 1-Click Launch WhatsApp
      </a>
      ${
        draft?.emailBody
          ? `<button type="button" class="btn btn-sm" data-copy-ziad-email="${esc(lead.id)}">${icon('copy', 11)} Copy Email</button>`
          : `<button type="button" class="btn btn-sm" data-action="copy-whatsapp" data-lead="${esc(lead.id)}">${icon('copy', 11)} Copy Message</button>`
      }
    </div>
    ${
      draft
        ? `<div class="ziad-meta-strip">
            <div><strong>Email subject:</strong> <span dir="auto">${esc(draft.emailSubject)}</span></div>
            <div style="margin-top:4px"><strong>48h follow-up angle:</strong> ${esc(draft.followUpAngle)}</div>
          </div>`
        : `<div class="small-note">Tap <b>Draft Outreach with Ziad</b> to generate tailored WhatsApp & email copy grounded in ${esc(lead.brand)}'s Brand Brain.</div>`
    }
  </div>`;
}

function renderBattlecardContent(lead) {
  if (!lead) return '';
  const bc = lead.battlecard;
  const isBusyThis = state.aiBusy?.kind === 'battlecard' && state.aiBusy.targetId === lead.id;
  const isAnyBusy = Boolean(state.aiBusy);

  if (!bc) {
    return `<div class="battlecard">
        <div class="battlecard-label">Client's top pain</div>
        <div class="battlecard-value">${esc(lead.pain)}</div>
      </div>
      <div class="battlecard">
        <div class="battlecard-label">Recommended product & anchor</div>
        <div class="battlecard-value">${esc(lead.product)} · ${esc(fullCurrency(lead.value))} target value</div>
      </div>
      <button type="button" class="btn btn-sm btn-primary" style="width:100%" data-generate-battlecard="${esc(lead.id)}" ${isAnyBusy ? 'disabled' : ''}>
        ${isBusyThis ? '<span class="ai-spinner"></span> Nadia Mansour is preparing battlecard…' : `${icon('sparkle', 12)} Generate Battlecard`}
      </button>`;
  }

  return `<div class="battlecard">
      <div class="battlecard-label">60-second opening hook</div>
      <div class="battlecard-value">${esc(bc.openingHook)}</div>
    </div>
    <div class="battlecard">
      <div class="battlecard-label">Top pain points</div>
      <ul class="battlecard-list">
        ${(bc.topPainPoints || []).map((pt) => `<li>${esc(pt)}</li>`).join('')}
      </ul>
    </div>
    <div class="detail-grid" style="margin-bottom:9px">
      <div class="battlecard" style="margin:0">
        <div class="battlecard-label">Recommended product</div>
        <div class="battlecard-value">${esc(bc.recommendedProduct)}</div>
      </div>
      <div class="battlecard" style="margin:0">
        <div class="battlecard-label">Pricing anchor</div>
        <div class="battlecard-value" style="color:#078c88">${esc(fullCurrency(bc.pricingAnchorUsd))}</div>
      </div>
    </div>
    <div class="battlecard">
      <div class="battlecard-label">Likely objections & rebuttals</div>
      ${(bc.likelyObjections || [])
        .map(
          (item) => `<div class="objection-item">
            <div class="objection-q">“${esc(item.objection)}”</div>
            <div class="objection-a">${esc(item.rebuttal)}</div>
          </div>`
        )
        .join('')}
    </div>
    <div class="battlecard">
      <div class="battlecard-label">Closing goal</div>
      <div class="battlecard-value">${esc(bc.closingGoal)}</div>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px">
      <span class="small-note">Cached ${esc(formatTimestamp(bc.generatedAt))}</span>
      <button type="button" class="btn btn-sm" data-generate-battlecard="${esc(lead.id)}" ${isAnyBusy ? 'disabled' : ''}>
        ${isBusyThis ? '<span class="ai-spinner"></span> Refreshing…' : `${icon('sparkle', 11)} Refresh Battlecard`}
      </button>
    </div>`;
}

function renderExecutiveAttention(user) {
  const isCeo = canPerformCeoAction(user);
  const breaches = getSlaBreaches(brandFilteredLeads());
  const openNudges = (getStoreState().nudges || []).filter((n) => n.status === 'OPEN');
  const strategicAlerts = brandFilteredAlerts();

  if (!breaches.length && !strategicAlerts.length) {
    return '<div class="empty-state">All clear — zero 24-hour SLA breaches or active alerts for this brand filter.</div>';
  }

  const slaHtml = breaches
    .map(({ lead, hoursOverdue, hoursSinceTouch }) => {
      const existingNudge = openNudges.find((n) => n.leadId === lead.id);
      const touchCopy = hoursSinceTouch === null ? 'No touchpoint recorded' : `Untouched ${hoursSinceTouch}h`;
      return `<div class="alert-row">
        <span class="alert-icon red">${icon('warning')}</span>
        <div>
          <div class="alert-title">
            <span class="sla-badge">SLA_BREACH</span> ${esc(lead.company)} · ${esc(lead.rep)}
          </div>
          <div class="alert-desc">${esc(touchCopy)} (${hoursOverdue}h overdue) · ${esc(lead.stage)} · ${esc(money(lead.value))} · Score ${esc(lead.score)}</div>
          <div class="sla-alert-actions">
            ${
              isCeo
                ? `<button type="button" class="btn btn-sm btn-danger" data-nudge-lead="${esc(lead.id)}" data-hours-overdue="${hoursOverdue}">
                    ${icon('bell', 11)} ${existingNudge ? 'Nudge Rep Again' : 'Nudge Rep'}
                  </button>`
                : ''
            }
            <button type="button" class="btn btn-sm" data-lead="${esc(lead.id)}">Open Deal</button>
            ${existingNudge ? `<span class="meta-tag">Nudged ${esc(formatTimestamp(existingNudge.createdAt))}</span>` : ''}
          </div>
        </div>
        <span class="alert-time" style="color:var(--red);font-weight:700">${hoursOverdue}h over</span>
      </div>`;
    })
    .join('');

  const otherHtml = strategicAlerts
    .map(
      (al) => `<div class="alert-row">
        <span class="alert-icon ${safeSeverity(al.severity)}">${icon(al.icon)}</span>
        <div>
          <div class="alert-title">${esc(al.title)}</div>
          <div class="alert-desc">${esc(al.desc)}</div>
        </div>
        <span class="alert-time">${esc(al.time)}</span>
      </div>`
    )
    .join('');

  return `<div class="alert-list">${slaHtml}${otherHtml}</div>`;
}

function renderMiniApprovals(approvalsList) {
  const pending = approvalsList.filter((a) => (a.status || 'PENDING') === 'PENDING');
  if (!pending.length) {
    return '<div class="empty-state">All clear — no proposals waiting for this filter.</div>';
  }
  return pending
    .slice(0, 3)
    .map(
      (a) => `<div class="approval-mini" style="cursor:pointer" data-approval-action="inspect" data-id="${esc(a.id)}">
        <span class="agent-avatar ${safeTone(a.tone)}">${esc(a.initials)}</span>
        <div class="approval-main">
          <div class="approval-name">${esc(a.title)}</div>
          <div class="approval-meta">${esc(a.agent)} · ${esc(a.type)} · ${esc(a.brand)}</div>
        </div>
        <span class="mini-status">PENDING</span>
      </div>`
    )
    .join('');
}

function renderActivityFeed(activitiesList) {
  if (!activitiesList.length) {
    return '<div class="empty-state">No recent activity for this brand filter.</div>';
  }
  return activitiesList
    .slice(0, 5)
    .map(
      (a) => `<div class="activity-row">
        <span class="activity-mark">${icon('check', 12)}</span>
        <div class="activity-copy"><strong>${esc(a.actor)}</strong> ${esc(a.action)}</div>
        <span class="activity-time">${esc(a.time || formatTimestamp(a.createdAt))}</span>
      </div>`
    )
    .join('');
}

function renderBrandProfiles({ filterByActiveBrand = false } = {}) {
  const { user } = getAuthState();
  const isCeo = canPerformCeoAction(user);
  let brands = getStoreState().brands;
  if (filterByActiveBrand && state.brand !== 'All Brands') {
    brands = brands.filter((b) => b.name === state.brand);
  }
  return `<div class="brand-cards" style="${brands.length === 1 ? 'grid-template-columns:1fr' : ''}">${brands
    .map((b) => {
      const isSports = b.accent === 'sports' || b.name === 'Vescio Sports';
      return `<article class="brand-card">
        <div class="brand-card-top ${isSports ? 'sports' : ''}"></div>
        <div class="brand-card-inner">
          <div class="brand-card-title">
            <h3>${esc(b.name)}</h3>
            <span class="brand-card-tag">${esc(b.tagline)}</span>
          </div>
          <p>${esc(b.description)}</p>
          <div class="product-chips">
            ${(b.products || []).map((p) => `<span class="product-chip">${esc(p)}</span>`).join('')}
          </div>
          <div class="brand-facts">
            <div>
              <div class="fact-label">Core ICP</div>
              <div class="fact-value">${esc(b.icp)}</div>
            </div>
            <div>
              <div class="fact-label">Brand voice</div>
              <div class="fact-value">${esc(b.tone)}</div>
            </div>
            <div>
              <div class="fact-label">Pricing tiers</div>
              <div class="fact-value">${esc((b.pricingTiers || []).join(' · '))}</div>
            </div>
          </div>
          ${
            isCeo
              ? `<div class="brand-card-actions">
                  <span class="small-note">${b.updatedAt ? `Updated ${esc(formatTimestamp(b.updatedAt))}` : 'Synced in Brand Brain'}</span>
                  <button class="btn btn-sm" data-edit-brand="${esc(b.id)}">${icon('edit', 12)} Edit Brand Brain</button>
                </div>`
              : ''
          }
        </div>
      </article>`;
    })
    .join('')}</div>`;
}

function computeBrandMetrics() {
  const leadsList = brandFilteredLeads();
  const approvalsList = brandFilteredApprovals();
  const openDeals = leadsList.filter((l) => l.stage !== 'Lost' && l.stage !== 'Won');
  const wonDeals = leadsList.filter((l) => l.stage === 'Won');
  const totalPipeline = openDeals.reduce((sum, l) => sum + (Number(l.value) || 0), 0);
  const qualifiedLeads = leadsList.filter((l) => Number(l.score) >= 70 || l.stage !== 'New Lead');
  const avgScore = leadsList.length
    ? Math.round(leadsList.reduce((sum, l) => sum + (Number(l.score) || 0), 0) / leadsList.length)
    : 0;
  const pendingCount = approvalsList.filter((a) => (a.status || 'PENDING') === 'PENDING').length;
  const approvedCampaigns = approvalsList.filter(
    (a) => a.status === 'APPROVED' && (a.type === 'Weekly sprint' || a.type === 'Social campaign')
  ).length;
  const baseCampaigns = state.brand === 'All Brands' ? 6 : 3;
  const activeCampaigns = baseCampaigns + approvedCampaigns;
  const lateStageCount = leadsList.filter((l) => ['Proposal Sent', 'Negotiation', 'Won'].includes(l.stage)).length;
  const winRate = leadsList.length
    ? (((wonDeals.length + lateStageCount * 0.35) / leadsList.length) * 100).toFixed(1)
    : '0.0';
  const demosCount = leadsList.filter((l) => l.stage === 'Demo Scheduled').length;
  const slaBreaches = getSlaBreaches(leadsList);
  const slaRiskCount = slaBreaches.length;

  return {
    leadsList,
    openDeals,
    wonDeals,
    totalPipeline,
    qualifiedLeads,
    avgScore,
    pendingCount,
    activeCampaigns,
    approvedCampaigns,
    winRate,
    demosCount,
    slaBreaches,
    slaRiskCount
  };
}

function dashboard() {
  const { user } = getAuthState();
  const isCeo = canPerformCeoAction(user);
  const brandLine = state.brand === 'All Brands' ? 'across both Vescio businesses' : `for ${state.brand}`;
  const m = computeBrandMetrics();
  const analytics = computePerformanceAnalytics(state.brand);
  const alertsList = brandFilteredAlerts();
  const totalAttentionCount = m.slaBreaches.length + alertsList.length;
  const approvalsList = brandFilteredApprovals();
  const activitiesList = brandFilteredActivities();
  const store = getStoreState();
  const isDavidBusy = state.aiBusy?.kind === 'david';

  return `${pageHead(
    'Your growth system, in motion.',
    `A clear view of pipeline, campaigns, and the decisions that need a human touch ${brandLine}.`,
    'EXECUTIVE COMMAND CENTER',
    `${
      isCeo
        ? `<button class="btn" data-run-david-audit ${state.aiBusy ? 'disabled' : ''}>
            ${isDavidBusy ? '<span class="ai-spinner dark"></span> Auditing…' : `${icon('chart')}<span>Run Audit with David</span>`}
          </button>`
        : ''
    }
     <button class="btn btn-primary" data-modal="new-brief">${icon('sparkle')}<span>New brief</span></button>`
  )}
  ${brandSwitch()}
  <div class="kpi-grid">
    ${kpi('Pipeline value', fullCurrency(m.totalPipeline), `${m.openDeals.length} open deals| · ${state.brand}`, 'dollar')}
    ${kpi('Active campaigns', String(m.activeCampaigns).padStart(2, '0'), `${m.approvedCampaigns} approved| in queue`, 'megaphone')}
    ${kpi('AI-qualified leads', String(m.qualifiedLeads.length).padStart(2, '0'), `Avg score ${m.avgScore}| / 100`, 'target')}
    ${kpi('Win rate', `${analytics.overallWinRatePct}%`, `${analytics.wonDealsCount} won (${money(analytics.totalWonUsd)})| · ${analytics.totalLeads} total`, 'trend')}
    ${kpi(
      'Pending approvals',
      String(m.pendingCount).padStart(2, '0'),
      m.pendingCount > 0 ? `${m.pendingCount} awaiting| CEO decision` : 'All clear| queue reviewed',
      'inbox',
      m.pendingCount > 0 ? 'warning' : 'positive'
    )}
  </div>
  <div class="dashboard-grid">
    <section class="panel">
      <div class="panel-head">
        <div>
          <div class="panel-title">Live pipeline breakdown · ${esc(state.brand)}</div>
          <div class="panel-caption">Real-time deal count and USD value per CRM stage</div>
        </div>
        <button class="text-link" data-route="/crm">Open pipeline ${icon('chevron', 11)}</button>
      </div>
      <div class="panel-body">
        <div class="pipeline-header">
          <div class="pipeline-total">${esc(fullCurrency(analytics.totalOpenPipeline))} <small>open · ${esc(fullCurrency(analytics.totalWonUsd))} won</small></div>
          <span class="stage-pill green">${analytics.openDealsCount} active deals</span>
        </div>
        ${renderLivePipelineChart(analytics)}
        <div class="chart-legend">
          <span><i class="legend-dot"></i>Open stages &nbsp; <i class="legend-dot won"></i>Closed Won${analytics.lostDealsCount ? ` · ${analytics.lostDealsCount} Lost` : ''}</span>
          <span>Live from ${store.mode === 'firebase' ? 'Firestore' : 'Local Store'}</span>
        </div>
      </div>
    </section>
    <section class="panel">
      <div class="panel-head">
        <div>
          <div class="panel-title">Executive attention</div>
          <div class="panel-caption">Live 24-hour SLA monitor & performance signals · ${esc(state.brand)}</div>
        </div>
        <span class="stage-pill ${m.slaBreaches.length ? 'orange' : 'green'}">${m.slaBreaches.length ? `${m.slaBreaches.length} SLA breach` : `${totalAttentionCount} active`}</span>
      </div>
      <div class="panel-body">${renderExecutiveAttention(user)}</div>
    </section>
  </div>
  ${
    isCeo
      ? `<section class="panel" style="margin-bottom:14px">
          <div class="panel-head">
            <div>
              <div class="panel-title">Salesman Performance & SLA Leaderboard · ${esc(state.brand)}</div>
              <div class="panel-caption">Live rep execution metrics computed from CRM pipeline & 24h SLA tracker</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              ${
                state.davidAudit
                  ? `<button class="btn btn-sm" data-modal="david-audit">${icon('file', 11)} View Last Audit</button>`
                  : ''
              }
              <button class="btn btn-sm btn-primary" data-run-david-audit ${state.aiBusy ? 'disabled' : ''}>
                ${isDavidBusy ? '<span class="ai-spinner"></span> Auditing…' : `${icon('sparkle', 11)} Run Audit with David`}
              </button>
            </div>
          </div>
          <div class="panel-body" style="padding:0">${renderRepLeaderboard(analytics)}</div>
        </section>`
      : ''
  }
  <div class="bottom-grid">
    <section class="panel">
      <div class="panel-head">
        <div>
          <div class="panel-title">Waiting for your decision</div>
          <div class="panel-caption">AI proposals stay in review until you approve</div>
        </div>
        <button class="text-link" data-route="/approvals">View queue ${icon('chevron', 11)}</button>
      </div>
      <div class="panel-body">${renderMiniApprovals(approvalsList)}</div>
    </section>
    <section class="panel">
      <div class="panel-head">
        <div>
          <div class="panel-title">Department activity</div>
          <div class="panel-caption">Live audit log across AI and executive actions</div>
        </div>
        <button class="text-link" data-route="/team">Meet the team ${icon('chevron', 11)}</button>
      </div>
      <div class="panel-body">${renderActivityFeed(activitiesList)}</div>
    </section>
  </div>
  <div class="section-row">
    <div class="section-title">Two businesses. One growth operating system.</div>
    <button class="text-link" data-route="/campaigns">Open brand brains ${icon('chevron', 11)}</button>
  </div>
  ${renderBrandProfiles({ filterByActiveBrand: true })}`;
}

function approvalsPage() {
  const all = getStoreState().approvals;
  const pendingTotal = all.filter((a) => (a.status || 'PENDING') === 'PENDING').length;
  const approvedTotal = all.filter((a) => a.status === 'APPROVED').length;
  const rejectedTotal = all.filter((a) => a.status === 'REJECTED').length;
  const visible = filteredApprovalsForQueue();

  return `${pageHead(
    'Executive approval queue',
    'AI prepares the recommendation. You keep the final call. Approving sprints and calendars automatically launches them into Campaign Studio.',
    'HUMAN-IN-THE-LOOP',
    `<button class="btn btn-primary" data-modal="new-brief">${icon('sparkle')}<span>Plan sprint with Elena</span></button>`
  )}
  <div class="approval-stat-strip">
    <div class="approval-stat">
      <div class="approval-stat-value">${pendingTotal}</div>
      <div class="approval-stat-label">Awaiting your review</div>
    </div>
    <div class="approval-stat">
      <div class="approval-stat-value">${approvedTotal}</div>
      <div class="approval-stat-label">Approved</div>
    </div>
    <div class="approval-stat">
      <div class="approval-stat-value">${rejectedTotal}</div>
      <div class="approval-stat-label">Rejected</div>
    </div>
  </div>
  <div class="section-row" style="margin-top:2px">
    <div>
      <div class="section-title">Proposals <span style="color:#99a3b1;font-weight:500">· ${visible.length} shown</span></div>
      <div class="section-hint" style="margin-top:5px">Review the strategy, delegated tasks, or content slots before approving or rejecting.</div>
    </div>
    <div class="filter-row">
      <select class="filter-select" id="approvalStatusFilter" aria-label="Filter by status">
        <option value="PENDING" ${state.approvalStatusFilter === 'PENDING' ? 'selected' : ''}>Pending (${pendingTotal})</option>
        <option value="ALL" ${state.approvalStatusFilter === 'ALL' ? 'selected' : ''}>All statuses (${all.length})</option>
        <option value="APPROVED" ${state.approvalStatusFilter === 'APPROVED' ? 'selected' : ''}>Approved (${approvedTotal})</option>
        <option value="REJECTED" ${state.approvalStatusFilter === 'REJECTED' ? 'selected' : ''}>Rejected (${rejectedTotal})</option>
      </select>
      <select class="filter-select" id="approvalFilter" aria-label="Filter by brand">
        <option value="All brands" ${state.approvalBrandFilter === 'All brands' ? 'selected' : ''}>All brands</option>
        <option value="Vescio AI" ${state.approvalBrandFilter === 'Vescio AI' ? 'selected' : ''}>Vescio AI</option>
        <option value="Vescio Sports" ${state.approvalBrandFilter === 'Vescio Sports' ? 'selected' : ''}>Vescio Sports</option>
      </select>
      <select class="filter-select" id="approvalType" aria-label="Filter by proposal type">
        <option value="All proposal types" ${state.approvalTypeFilter === 'All proposal types' ? 'selected' : ''}>All proposal types</option>
        <option value="Weekly sprint" ${state.approvalTypeFilter === 'Weekly sprint' ? 'selected' : ''}>Weekly sprint</option>
        <option value="Social campaign" ${state.approvalTypeFilter === 'Social campaign' ? 'selected' : ''}>Social campaign</option>
        <option value="Outreach batch" ${state.approvalTypeFilter === 'Outreach batch' ? 'selected' : ''}>Outreach batch</option>
        <option value="Performance change" ${state.approvalTypeFilter === 'Performance change' ? 'selected' : ''}>Performance change</option>
      </select>
    </div>
  </div>
  <div class="queue-list">
    ${
      visible
        .map((a) => {
          const status = a.status || 'PENDING';
          const statusClass = status === 'APPROVED' ? 'approved' : status === 'REJECTED' ? 'rejected' : 'pending';
          const pillTone = status === 'APPROVED' ? 'green' : status === 'REJECTED' ? 'orange' : '';
          const extraBadge =
            Array.isArray(a.tasks) && a.tasks.length
              ? `<span class="meta-tag">${a.tasks.length} sprint tasks</span>`
              : Array.isArray(a.calendarSlots) && a.calendarSlots.length
              ? `<span class="meta-tag">${a.calendarSlots.length} calendar slots${a.languageMode ? ` · ${esc(a.languageMode)}` : ''}</span>`
              : '';
          return `<article class="queue-card ${statusClass}" data-approval-card="${esc(a.id)}">
            <span class="agent-avatar ${safeTone(a.tone)}">${esc(a.initials)}</span>
            <div class="queue-copy">
              <div class="queue-title">${esc(a.title)}</div>
              <div class="queue-summary">${esc(a.summary)}</div>
              <div class="queue-meta">
                <span class="stage-pill ${pillTone}">${esc(status)}</span>
                <span class="meta-tag">${esc(a.agent)}</span>
                <span class="brand-label ${a.brand === 'Vescio Sports' ? 'sports' : ''}">${esc(a.brand)}</span>
                ${(a.channels || []).map((c) => `<span class="meta-tag">${esc(c)}</span>`).join('')}
                ${extraBadge}
              </div>
              ${
                a.decidedBy || a.editNotes
                  ? `<div class="decision-meta">
                      ${a.decidedBy ? `<strong>${esc(status)}</strong> by ${esc(a.decidedBy)} · ${esc(formatTimestamp(a.decidedAt))}` : ''}
                      ${a.editNotes ? `${a.decidedBy ? '<br>' : ''}<b>CEO notes:</b> ${esc(a.editNotes)}` : ''}
                    </div>`
                  : ''
              }
              <div class="queue-actions">
                ${
                  status !== 'APPROVED'
                    ? `<button class="btn btn-sm btn-primary" data-approval-action="approve" data-id="${esc(a.id)}">${icon('check', 12)} Approve</button>`
                    : ''
                }
                <button class="btn btn-sm" data-approval-action="inspect" data-id="${esc(a.id)}">${icon('file', 12)} Review proposal</button>
                <button class="btn btn-sm btn-quiet" data-approval-action="edit" data-id="${esc(a.id)}">${icon('edit', 12)} Edit</button>
                ${
                  status !== 'REJECTED'
                    ? `<button class="btn btn-sm btn-quiet" data-approval-action="reject" data-id="${esc(a.id)}">Reject</button>`
                    : ''
                }
              </div>
            </div>
            <div class="queue-right">
              <div class="queue-date">${esc(a.date)}</div>
              <div class="queue-type">${esc(a.type)}</div>
            </div>
          </article>`;
        })
        .join('') ||
      '<div class="panel empty-state">No proposals match these filters. Try switching status to "All statuses".</div>'
    }
  </div>`;
}

function teamPage() {
  const { user } = getAuthState();
  const isCeo = canPerformCeoAction(user);
  const agents = getStoreState().aiEmployees;
  const activeCount = agents.filter((a) => (a.status || 'ACTIVE') === 'ACTIVE').length;
  const pausedCount = agents.length - activeCount;

  return `${pageHead(
    'The AI marketing department',
    'Six specialized operators. Clear mandates, visible permissions, and human oversight at every decision boundary.',
    'FUNCTIONAL IDENTITIES',
    `<span class="stage-pill ${pausedCount ? 'orange' : 'green'}">${activeCount} active${pausedCount ? ` · ${pausedCount} paused` : ''}</span>`
  )}
  <div class="section-row" style="margin-top:0">
    <div>
      <div class="section-title">Department roster <span style="font-weight:500;color:#929bab">· ${agents.length} specialists</span></div>
      <div class="section-hint" style="margin-top:5px">Functional identities—not roleplay. Edits immediately shape every live Gemini agent run.</div>
    </div>
  </div>
  <div class="team-grid">
    ${agents
      .map((a) => {
        const isPaused = a.status === 'PAUSED';
        return `<article class="agent-card ${isPaused ? 'paused' : ''}">
          <div class="agent-card-head">
            <span class="agent-avatar large ${safeTone(a.tone)}">${esc(a.initials)}</span>
            <div>
              <div class="agent-full-name">${esc(a.name)}</div>
              <div class="agent-role">${esc(a.role)}</div>
            </div>
            <span class="online-tag ${isPaused ? 'paused' : ''}">${isPaused ? 'PAUSED' : 'ACTIVE'}</span>
          </div>
          <div class="mandate">${esc(a.mandate)}</div>
          <div class="agent-stat-row">
            <div>
              <div class="agent-stat-label">Core KPI</div>
              <div class="agent-stat-value">${esc(a.kpi)}</div>
            </div>
            <div>
              <div class="agent-stat-label">Decision bias</div>
              <div class="agent-stat-value">${esc(a.bias)}</div>
            </div>
          </div>
          <div class="agent-stat-row">
            <div>
              <div class="agent-stat-label">Active work</div>
              <div class="agent-stat-value">${esc(a.tasks)}</div>
            </div>
            <div>
              <div class="agent-stat-label">Human gate</div>
              <div class="agent-stat-value">${esc(a.humanGate || (a.name === 'Ziad' ? 'Required before send' : 'CEO approval for strategy'))}</div>
            </div>
          </div>
          <div class="permission-row">
            <span class="permission-label">System permissions</span>
            <span class="permission-tags">${(a.permissions || []).map((p) => `<span class="permission-tag">${esc(p)}</span>`).join('')}</span>
          </div>
          ${
            isCeo
              ? `<div class="agent-card-actions">
                  <span class="small-note">${a.updatedAt ? `Updated ${esc(formatTimestamp(a.updatedAt))}` : 'Identity synced'}</span>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    ${
                      a.id === 'ai-david-park'
                        ? `<button class="btn btn-sm btn-primary" data-run-david-audit ${state.aiBusy || isPaused ? 'disabled' : ''}>
                            ${state.aiBusy?.kind === 'david' ? '<span class="ai-spinner"></span> Auditing…' : `${icon('chart', 12)} Run Audit with David`}
                          </button>`
                        : a.id === 'ai-maya-lin'
                        ? `<button class="btn btn-sm btn-primary" data-modal="maya-import" ${isPaused ? 'disabled' : ''}>${icon('upload', 12)} Import & Score Leads</button>`
                        : ''
                    }
                    <button class="btn btn-sm" data-edit-agent="${esc(a.id)}">${icon('edit', 12)} Edit Identity</button>
                  </div>
                </div>`
              : ''
          }
        </article>`;
      })
      .join('')}
  </div>
  <div class="panel" style="margin-top:14px">
    <div class="panel-head">
      <div>
        <div class="panel-title">Operating principle</div>
        <div class="panel-caption">AI prepares, humans approve, salespeople own the relationship</div>
      </div>
      <span class="stage-pill blue">Human-in-the-loop</span>
    </div>
    <div class="panel-body" style="font-size:10px;color:#738096;line-height:1.65">Agents read live Brand Brains and functional identities before generating sprints, bilingual calendars, and commercial proposals. Strategy and publication actions stay gated in the CEO Approval Queue.</div>
  </div>`;
}

function campaignPage() {
  const store = getStoreState();
  const pendingCount = allPendingApprovals().length;
  const sprint = store.campaigns?.activeSprint;
  const tasks = Array.isArray(sprint?.tasks) ? sprint.tasks : [];
  const doneCount = tasks.filter((t) => t.done).length;
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  const activeBrandTab = state.brandCampaignTab === 'Vescio Sports' ? 'Vescio Sports' : 'Vescio AI';
  const slots = store.campaigns?.calendars?.[activeBrandTab] || [];

  const channelCounts = ['LinkedIn', 'Instagram', 'WhatsApp', 'Email'].map((ch) => ({
    channel: ch,
    count: slots.filter((s) => String(s.channel || '').toLowerCase() === ch.toLowerCase()).length
  }));

  const isElenaBusy = state.aiBusy?.kind === 'elena';
  const isTariqBusy = state.aiBusy?.kind === 'tariq';

  return `${pageHead(
    'Brand brains & campaign studio',
    'Keep each brand’s audience and voice distinct, then run Elena Vance and Tariq Haddad to plan sprints and bilingual calendars.',
    'MARKETING OPERATIONS',
    `<button class="btn btn-primary" data-modal="new-brief" ${isElenaBusy ? 'disabled' : ''}>${
      isElenaBusy ? '<span class="ai-spinner"></span><span>Elena Vance is drafting…</span>' : `${icon('sparkle')}<span>Plan Weekly Sprint with Elena</span>`
    }</button>`
  )}
  <div class="campaign-top-grid">
    <section class="panel">
      <div class="panel-head">
        <div>
          <div class="panel-title">Brand brains</div>
          <div class="panel-caption">Live positioning, product map, ICP, and pricing guardrails</div>
        </div>
        <span class="stage-pill green">${store.brands.length} active</span>
      </div>
      <div class="panel-body">${renderBrandProfiles()}</div>
    </section>
    <section class="panel">
      <div class="panel-head">
        <div>
          <div class="panel-title">Sprint in progress</div>
          <div class="panel-caption">${esc(sprint?.period || 'Active Sprint')}</div>
        </div>
        <span class="stage-pill green">${esc(sprint?.status || 'ON TRACK')}</span>
      </div>
      <div class="panel-body">
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">
          <div>
            <div style="font-size:12px;font-weight:680;color:#344158">${esc(sprint?.title || 'No active sprint')}</div>
            <div class="small-note" style="margin-top:4px">${esc(sprint?.ownerAgent || 'Elena Vance')} · ${esc(sprint?.budget || 'Lean budget')}</div>
          </div>
          <span class="brand-label ${sprint?.brand === 'Vescio Sports' ? 'sports' : ''}">${esc(sprint?.brand || 'Vescio AI')}</span>
        </div>
        <div class="sprint-progress"><span style="width:${pct}%"></span></div>
        <div class="sprint-meta"><span>${doneCount} of ${tasks.length} sprint tasks complete</span><span>${pct}%</span></div>
        <div class="sprint-task-list">
          ${tasks
            .map(
              (t, idx) => `<button type="button" class="sprint-task-row ${t.done ? 'done' : ''}" data-toggle-sprint-task="${idx}">
                <span class="sprint-check">${t.done ? icon('check', 10) : ''}</span>
                <span class="sprint-task-copy">
                  <div class="sprint-task-title">${esc(t.title)}</div>
                  <div class="sprint-task-meta">${esc(t.ownerAgent)} · ${esc(t.channel)} · Due ${esc(t.dueDay)}</div>
                </span>
              </button>`
            )
            .join('')}
        </div>
        <div class="section-row" style="margin:12px 0 2px">
          <span class="section-hint">${pendingCount} queue items pending CEO approval.</span>
          <button class="text-link" data-route="/approvals">Review queue</button>
        </div>
      </div>
    </section>
  </div>
  <div class="section-row">
    <div>
      <div class="section-title">Content calendar · ${esc(activeBrandTab)}</div>
      <div class="section-hint" style="margin-top:4px">Mon–Fri schedule · click any card to inspect full copy, CTA, and visual brief.</div>
    </div>
    <div class="filter-row">
      <div class="toggle-group">
        <button class="toggle-btn ${activeBrandTab === 'Vescio AI' ? 'active' : ''}" data-campaign-brand="Vescio AI">Vescio AI</button>
        <button class="toggle-btn ${activeBrandTab === 'Vescio Sports' ? 'active' : ''}" data-campaign-brand="Vescio Sports">Vescio Sports</button>
      </div>
      <button class="btn btn-primary" data-modal="generate-calendar" ${isTariqBusy ? 'disabled' : ''}>
        ${isTariqBusy ? '<span class="ai-spinner"></span><span>Tariq is crafting…</span>' : `${icon('sparkle')}<span>Generate Weekly Calendar</span>`}
      </button>
    </div>
  </div>
  <section class="panel calendar">
    <div class="calendar-scroll">
      <div class="calendar-grid">
        <div class="cal-day"></div>
        ${CALENDAR_DAYS.map(([, label], i) => `<div class="cal-day ${i === 0 ? 'active' : ''}">${esc(label)}</div>`).join('')}
        ${CALENDAR_TIMES.map((timeSlot) => {
          const cells = CALENDAR_DAYS.map(([dayKey]) => {
            const matching = slots.filter(
              (s) =>
                String(s.day || '').toLowerCase() === dayKey.toLowerCase() &&
                String(s.timeSlot || '') === timeSlot
            );
            return `<div class="cal-cell">${matching
              .map(
                (slot) => `<button type="button" class="cal-event cal-event-btn ${channelTone(slot.channel)}" data-open-cal-slot="${esc(slot.id)}">
                  ${esc(slot.channel)} · ${esc(slot.title)}<br><span style="opacity:.78;font-weight:500">${esc(slot.status || 'Scheduled')}</span>
                </button>`
              )
              .join('')}</div>`;
          }).join('');
          return `<div class="cal-time">${esc(timeSlot)}</div>${cells}`;
        }).join('')}
      </div>
    </div>
  </section>
  <div class="section-row">
    <div class="section-title">Channel mix · ${esc(activeBrandTab)}</div>
    <span class="section-hint">Live counts from the active weekly calendar</span>
  </div>
  <div class="panel">
    <div class="panel-body" style="display:flex;gap:10px;flex-wrap:wrap;padding-top:14px">
      ${channelCounts
        .map((c) => `<span class="product-chip">${esc(c.channel)} · ${c.count} ${c.count === 1 ? 'asset' : 'assets'}</span>`)
        .join('')}
    </div>
  </div>`;
}

const stageTone = (s) =>
  s === 'Won' ? 'green' : s === 'Negotiation' ? 'orange' : s === 'Proposal Sent' ? 'purple' : s === 'Demo Scheduled' ? 'blue' : '';

function leadTable(rows, user) {
  return `<div class="panel table-wrap">
    <table class="data-table">
      <thead>
        <tr>
          <th>Company / Contact</th>
          <th>AI score</th>
          <th>Product</th>
          <th>Value</th>
          <th>Stage</th>
          <th>Owner</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map((l) => {
            const editable = canEditLead(user, l);
            const sla = evaluateLeadSla(l);
            return `<tr>
              <td>
                <button class="table-link" data-lead="${esc(l.id)}">
                  <span class="company-cell">
                    <span class="company-logo">${esc(l.initials)}</span>
                    <span>
                      <span class="company-name">${esc(l.company)} ${sla.isBreach ? `<span class="sla-badge">SLA ${sla.hoursOverdue}h</span>` : ''}</span>
                      <span class="company-sub">${esc(l.contact)} · ${esc(l.title)}</span>
                    </span>
                  </span>
                </button>
              </td>
              <td><span class="score ${Number(l.score) < 75 ? 'medium' : ''}">${esc(l.score)}</span><span style="font-size:8px;color:#a0a8b4"> / 100</span></td>
              <td><span class="brand-label ${l.brand === 'Vescio Sports' ? 'sports' : ''}">${esc(l.product)}</span></td>
              <td style="font-weight:650;color:#47546b">${esc(money(l.value))}</td>
              <td>
                <select class="stage-select" data-stage-lead="${esc(l.id)}" aria-label="Change stage for ${esc(l.company)}" ${editable ? '' : 'disabled title="Assigned to another rep"'}>
                  ${PIPELINE_STAGES.map((st) => `<option value="${esc(st)}" ${l.stage === st ? 'selected' : ''}>${esc(st)}</option>`).join('')}
                </select>
              </td>
              <td>${esc(l.rep)}</td>
              <td><button class="icon-button btn-icon" data-lead="${esc(l.id)}" aria-label="Open ${esc(l.company)}">${icon('chevron', 13)}</button></td>
            </tr>`;
          })
          .join('')}
      </tbody>
    </table>
    ${rows.length ? '' : '<div class="empty-state">No leads match those filters.</div>'}
  </div>`;
}

function kanbanBoard(rows, user) {
  const shown = PIPELINE_STAGES.slice(0, 6);
  return `<div class="crm-board">${shown
    .map((stage) => {
      const deals = rows.filter((l) => l.stage === stage);
      const colValue = deals.reduce((s, d) => s + (Number(d.value) || 0), 0);
      return `<section class="kanban-col" data-drop-stage="${esc(stage)}">
        <div class="kanban-col-head">
          <span class="kanban-label">${esc(stage)}</span>
          <span class="kanban-count" title="${esc(fullCurrency(colValue))}">${deals.length}</span>
        </div>
        ${
          deals
            .map((l) => {
              const editable = canEditLead(user, l);
              const sla = evaluateLeadSla(l);
              return `<article class="deal-card ${editable ? '' : 'readonly'}" draggable="${editable ? 'true' : 'false'}" data-lead="${esc(l.id)}" data-drag-lead="${esc(l.id)}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:5px">
                  <div class="deal-title">${esc(l.product)}</div>
                  ${sla.isBreach ? `<span class="sla-badge">SLA ${sla.hoursOverdue}h</span>` : ''}
                </div>
                <div class="deal-company">${esc(l.company)}</div>
                <span class="brand-label ${l.brand === 'Vescio Sports' ? 'sports' : ''}">${esc(l.brand)}</span>
                <div class="deal-card-foot">
                  <span class="deal-value">${esc(money(l.value))} · <span class="score ${Number(l.score) < 75 ? 'medium' : ''}">${esc(l.score)}</span></span>
                  <span class="deal-owner" title="${esc(l.rep)}${editable ? '' : ' (View only)'}">${esc(l.owner)}</span>
                </div>
              </article>`;
            })
            .join('') || '<div class="small-note" style="padding:12px 3px">Drop a deal here</div>'
        }
      </section>`;
    })
    .join('')}</div>
    <div class="small-note" style="margin-top:8px">Drag cards across columns to update stage, or switch to Table / Deal 360° to mark deals Won or Lost.</div>`;
}

function crmPage() {
  const { user } = getAuthState();
  const rows = filteredLeadsForCrm();
  const m = computeBrandMetrics();
  const queryInput = `<label class="searchbox">${icon('search')}<input type="search" id="leadSearch" value="${esc(state.search)}" placeholder="Search company, contact, product" aria-label="Search leads"></label>`;

  return `${pageHead(
    'A pipeline built for both businesses',
    'Drag cards across stages, import & score leads with Maya Lin, or launch Ziad outreach and Nadia proposals directly from Deal 360°.',
    'HUMAN SALES · AI-ASSISTED',
    `<button class="btn" data-modal="maya-import">${icon('upload')}<span>Import & Score Leads (Maya)</span></button>
     <button class="btn btn-primary" data-modal="new-lead">${icon('plus')}<span>Add lead</span></button>`
  )}
  ${brandSwitch()}
  <div class="kpi-grid" style="grid-template-columns:repeat(4,minmax(0,1fr))">
    ${kpi('Open pipeline', money(m.totalPipeline), `${m.openDeals.length} active deals| · ${state.brand}`, 'dollar')}
    ${kpi('AI-qualified', String(m.qualifiedLeads.length).padStart(2, '0'), `Avg score ${m.avgScore}| / 100`, 'target')}
    ${kpi('Demos scheduled', String(m.demosCount).padStart(2, '0'), `${m.wonDeals.length} won| in portfolio`, 'calendar')}
    ${kpi('24h SLA breaches', String(m.slaRiskCount).padStart(2, '0'), m.slaRiskCount ? 'Over 24h SLA| human touch needed' : 'All SLAs| on track', 'warning', m.slaRiskCount ? 'warning' : 'positive')}
  </div>
  <div class="page-toolbar">
    <div class="filter-row">
      ${queryInput}
      <select class="filter-select" id="brandFilter" aria-label="Filter CRM by brand">
        <option value="All Brands" ${state.brand === 'All Brands' ? 'selected' : ''}>All brands</option>
        <option value="Vescio AI" ${state.brand === 'Vescio AI' ? 'selected' : ''}>Vescio AI</option>
        <option value="Vescio Sports" ${state.brand === 'Vescio Sports' ? 'selected' : ''}>Vescio Sports</option>
      </select>
    </div>
    <div class="toggle-group">
      <button class="toggle-btn ${state.crmMode === 'kanban' ? 'active' : ''}" data-crm-mode="kanban">Kanban</button>
      <button class="toggle-btn ${state.crmMode === 'table' ? 'active' : ''}" data-crm-mode="table">Table</button>
    </div>
  </div>
  <div class="section-row" style="margin-top:0">
    <div class="section-title">${state.crmMode === 'kanban' ? 'Opportunity stages' : 'All opportunities'} <span style="font-weight:500;color:#929bab">· ${rows.length} records</span></div>
    <span class="section-hint">Drag deals to advance stage · click any deal for 360° editing, Ziad SDR & Nadia Proposals</span>
  </div>
  ${state.crmMode === 'kanban' ? kanbanBoard(rows, user) : leadTable(rows, user)}`;
}

function fieldPage(user) {
  const store = getStoreState();
  const leads = store.leads;
  const isCeo = canPerformCeoAction(user);
  const repCode = user.role === 'salesman' ? user.repCode : 'OF';
  const repName = user.role === 'salesman' ? user.name : 'Omar Farah';
  const repTitle = user.role === 'salesman' ? user.roleLabel : 'Enterprise sales · Vescio AI';
  const repInitials = user.role === 'salesman' ? user.initials : 'OF';

  let assigned = leads.filter(
    (l) =>
      (user.role === 'salesman' && l.ownerUid && l.ownerUid === user.uid) ||
      l.owner === repCode
  );
  if (!assigned.length) {
    assigned = leads.filter((l) => l.stage !== 'Won' && l.stage !== 'Lost').slice(0, 4);
  }
  const openAssigned = assigned.filter((l) => l.stage !== 'Lost' && l.stage !== 'Won');
  const editableLeads = leads.filter((l) => l.stage !== 'Lost' && canEditLead(user, l));
  const selectorLeads = editableLeads.length ? editableLeads : assigned;

  const activeValue = openAssigned.reduce((s, l) => s + (Number(l.value) || 0), 0);
  const assignedBreaches = getSlaBreaches(openAssigned);
  const dueFollowups = assignedBreaches.length;

  const focusLead =
    selectorLeads.find((l) => l.id === state.fieldFocusLeadId) ||
    openAssigned[0] ||
    selectorLeads[0] ||
    leads[0];
  const selectedNoteLeadId =
    selectorLeads.some((l) => l.id === state.noteLeadId)
      ? state.noteLeadId
      : focusLead
      ? focusLead.id
      : '';

  const openNudges = (store.nudges || []).filter((n) => {
    if (n.status !== 'OPEN') return false;
    if (isCeo) return true;
    return (n.ownerUid && n.ownerUid === user.uid) || n.owner === repCode || n.rep === user.name;
  });

  const isPostCallBusy = state.aiBusy?.kind === 'postcall';
  const preview = state.postCallPreview;
  const previewLead = preview ? leads.find((l) => l.id === preview.leadId) : null;

  return `<div class="mobile-portal">
    ${pageHead(
      'A focused day in the field',
      'Live SLA priorities, Nadia pre-meeting battlecards, Ziad 1-click WhatsApp outreach, and zero-friction Post-Call AI logging.',
      'SALESMAN FIELD PORTAL',
      `<button class="btn" data-route="/crm">${icon('briefcase')}<span>Open CRM</span></button>`
    )}
    ${
      openNudges.length
        ? `<section class="nudge-banner" role="region" aria-label="CEO SLA reminders">
            <div class="nudge-banner-head">
              <div class="nudge-banner-title">${icon('warning', 14)} High-priority CEO SLA reminder (${openNudges.length})</div>
              <span class="sla-badge">ACTION REQUIRED</span>
            </div>
            ${openNudges
              .map(
                (n) => `<div class="nudge-item">
                  <div class="nudge-copy">
                    <strong>${esc(n.company)}</strong> (${esc(n.product)} · ${esc(n.hoursOverdue)}h overdue)<br>
                    ${esc(n.message)}
                    <div class="small-note" style="margin-top:3px">Sent by ${esc(n.nudgedBy)} · ${esc(formatTimestamp(n.createdAt))} · Owner: ${esc(n.rep)}</div>
                  </div>
                  <div class="filter-row">
                    <button type="button" class="btn btn-sm btn-primary" data-lead="${esc(n.leadId)}">Open Deal</button>
                    <button type="button" class="btn btn-sm" data-focus-field-lead="${esc(n.leadId)}">Battlecard & WhatsApp</button>
                    <button type="button" class="btn btn-sm btn-quiet" data-dismiss-nudge="${esc(n.id)}">Dismiss</button>
                  </div>
                </div>`
              )
              .join('')}
          </section>`
        : ''
    }
    <section class="portal-banner">
      <div>
        <div class="portal-greeting">MONDAY, JUNE 30 · FIELD BRIEFING</div>
        <div class="portal-title">Good morning, ${esc(repName.split(' ')[0])}.</div>
        <div class="portal-subtitle">You have ${openAssigned.length} active deals today. ${dueFollowups ? `${dueFollowups} ${dueFollowups === 1 ? 'deal has' : 'deals have'} breached the 24h follow-up SLA.` : 'All 24-hour follow-up SLAs are on track.'}</div>
      </div>
      <div class="rep-badge">
        <span class="user-avatar">${esc(repInitials)}</span>
        <div>
          <div class="rep-badge-name">${esc(repName)}</div>
          <div class="rep-badge-role">${esc(repTitle)}</div>
        </div>
      </div>
    </section>
    <div class="portal-kpis">
      <div class="portal-kpi">
        <div class="portal-kpi-value">${String(openAssigned.length).padStart(2, '0')}</div>
        <div class="portal-kpi-label">Assigned open deals</div>
      </div>
      <div class="portal-kpi">
        <div class="portal-kpi-value" style="${dueFollowups ? 'color:var(--red)' : ''}">${String(dueFollowups).padStart(2, '0')}</div>
        <div class="portal-kpi-label">24h SLA breaches</div>
      </div>
      <div class="portal-kpi">
        <div class="portal-kpi-value">${esc(money(activeValue))}</div>
        <div class="portal-kpi-label">Active pipeline</div>
      </div>
    </div>
    <div class="portal-grid">
      <div>
        <section class="panel">
          <div class="panel-head">
            <div>
              <div class="panel-title">Your next steps</div>
              <div class="panel-caption">Prioritized by live 24-hour SLA status and deal value</div>
            </div>
            <span class="stage-pill ${dueFollowups ? 'orange' : 'green'}">${dueFollowups ? `${dueFollowups} SLA due` : 'All clear'}</span>
          </div>
          <div class="panel-body">
            ${openAssigned
              .map((l, i) => {
                const sla = evaluateLeadSla(l);
                const isBusyThis = state.aiBusy?.kind === 'nadia' && state.aiBusy.targetId === l.id;
                const isAnyBusy = Boolean(state.aiBusy);
                return `<div class="followup-row">
                  <span class="followup-indicator" style="${sla.isBreach ? 'background:var(--red-soft);color:var(--red)' : ''}">${sla.isBreach ? '!' : String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <div class="followup-name">
                      ${esc(l.company)} ${sla.isBreach ? `<span class="sla-badge">SLA ${sla.hoursOverdue}h</span>` : ''}
                    </div>
                    <div class="followup-detail">${esc(l.stage)} · ${esc(l.contact)} · ${esc(l.product)}${l.nextFollowUpDate ? ` · Due ${esc(l.nextFollowUpDate)}` : ''}</div>
                  </div>
                  <div class="filter-row">
                    <button class="btn btn-sm btn-primary" data-generate-proposal="${esc(l.id)}" ${isAnyBusy ? 'disabled' : ''}>
                      ${isBusyThis ? '<span class="ai-spinner"></span> Building…' : `${icon('sparkle', 11)} AI Proposal`}
                    </button>
                    <button class="btn btn-sm" data-lead="${esc(l.id)}">Open</button>
                  </div>
                </div>`;
              })
              .join('') || '<div class="empty-state">No open deals currently assigned. Claim an unassigned lead in CRM Pipeline.</div>'}
          </div>
        </section>

        <section class="panel" style="margin-top:12px">
          <div class="panel-head">
            <div>
              <div class="panel-title">Zero-friction Post-Call AI Logger</div>
              <div class="panel-caption">Type rough notes after a meeting — Gemini parses stage, value, pain points, and follow-up date for 1-click confirmation.</div>
            </div>
            <span class="stage-pill blue">AI-assisted</span>
          </div>
          <div class="panel-body">
            <form class="note-form" id="callNoteForm">
              <div>
                <label class="small-note" for="callNoteLead">Deal</label>
                <select class="form-control" id="callNoteLead" ${isPostCallBusy ? 'disabled' : ''}>
                  ${selectorLeads
                    .map(
                      (l) =>
                        `<option value="${esc(l.id)}" ${l.id === selectedNoteLeadId ? 'selected' : ''}>${esc(l.company)} · ${esc(l.product)} (${esc(l.stage)})</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div>
                <label class="small-note" for="callNote">Raw post-call note</label>
                <textarea id="callNote" placeholder="e.g., Met owner of Gym X, interested in Vector for 300 members, wants pricing by Thursday" ${isPostCallBusy ? 'disabled' : ''}>${esc(state.note)}</textarea>
              </div>
              <button class="btn btn-primary" type="submit" ${state.aiBusy ? 'disabled' : ''}>
                ${isPostCallBusy ? '<span class="ai-spinner"></span> Parsing call note with AI…' : `${icon('sparkle')} Parse with AI`}
              </button>
            </form>

            ${
              preview && previewLead
                ? `<div class="postcall-preview">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                      <strong style="font-size:11px;color:#14233d">Preview & Confirm CRM Update · ${esc(previewLead.company)}</strong>
                      <span class="stage-pill blue">Ready to apply</span>
                    </div>
                    <div class="postcall-field">
                      <div class="postcall-field-label">AI Summary</div>
                      <div class="postcall-field-val">${esc(preview.summary)}</div>
                    </div>
                    <div class="postcall-preview-grid">
                      <div class="postcall-field">
                        <div class="postcall-field-label">Stage Change</div>
                        <div class="postcall-field-val">${esc(previewLead.stage)} → <strong style="color:#078c88">${esc(preview.recommendedStage)}</strong></div>
                      </div>
                      <div class="postcall-field">
                        <div class="postcall-field-label">Estimated Value (USD)</div>
                        <div class="postcall-field-val">${esc(fullCurrency(previewLead.value))} → <strong>${esc(fullCurrency(preview.estimatedValueUsd))}</strong></div>
                      </div>
                      <div class="postcall-field">
                        <div class="postcall-field-label">Next Follow-Up Date</div>
                        <div class="postcall-field-val">${esc(preview.nextFollowUpDate || 'Not set')}</div>
                      </div>
                      <div class="postcall-field">
                        <div class="postcall-field-label">Suggested Next Action</div>
                        <div class="postcall-field-val" style="text-transform:uppercase">${esc(preview.suggestedNextAction)}</div>
                      </div>
                    </div>
                    <div class="postcall-field">
                      <div class="postcall-field-label">Follow-Up Task</div>
                      <div class="postcall-field-val">${esc(preview.followUpTask)}</div>
                    </div>
                    <div class="postcall-field">
                      <div class="postcall-field-label">Updated Pain Points</div>
                      <div class="postcall-field-val">${esc(preview.updatedPainPoints)}</div>
                    </div>
                    <div class="filter-row" style="justify-content:flex-end">
                      <button type="button" class="btn btn-sm btn-quiet" data-action="discard-postcall">Discard</button>
                      <button type="button" class="btn btn-sm btn-primary" data-action="confirm-postcall">${icon('check', 12)} Confirm & Update CRM</button>
                    </div>
                  </div>`
                : ''
            }

            ${
              state.postCallApplied
                ? `<div class="divider"></div>
                   <div class="preview-box">
                     <strong>CRM updated for ${esc(state.postCallApplied.company)}</strong><br>
                     Stage, deal value, pain points, follow-up task, and 24h SLA timer have been persisted.
                     <div class="filter-row" style="margin-top:8px">
                       ${
                         state.postCallApplied.suggestedNextAction === 'proposal'
                           ? `<button type="button" class="btn btn-sm btn-primary" data-generate-proposal="${esc(state.postCallApplied.leadId)}" ${state.aiBusy ? 'disabled' : ''}>${icon('sparkle', 11)} Trigger Nadia PDF Proposal</button>`
                           : state.postCallApplied.suggestedNextAction === 'whatsapp'
                           ? `<button type="button" class="btn btn-sm btn-primary" data-draft-ziad="${esc(state.postCallApplied.leadId)}" ${state.aiBusy ? 'disabled' : ''}>${icon('sparkle', 11)} Draft Ziad WhatsApp</button>`
                           : `<button type="button" class="btn btn-sm btn-primary" data-lead="${esc(state.postCallApplied.leadId)}">Open Deal 360°</button>`
                       }
                     </div>
                   </div>`
                : ''
            }
          </div>
        </section>
      </div>

      <div>
        ${
          focusLead
            ? `<section class="panel">
                <div class="panel-head">
                  <div>
                    <div class="panel-title">Nadia Mansour · Pre-meeting battlecard</div>
                    <div class="panel-caption">Cached on deal for instant mobile review</div>
                  </div>
                  <span class="brand-label ${focusLead.brand === 'Vescio Sports' ? 'sports' : ''}">${esc(focusLead.product)}</span>
                </div>
                <div class="panel-body">
                  <div style="margin-bottom:10px">
                    <label class="small-note" for="fieldFocusLead">Select target deal</label>
                    <select class="form-control" id="fieldFocusLead">
                      ${selectorLeads
                        .map(
                          (l) =>
                            `<option value="${esc(l.id)}" ${l.id === focusLead.id ? 'selected' : ''}>${esc(l.company)} · ${esc(l.contact)} (${esc(l.product)})</option>`
                        )
                        .join('')}
                    </select>
                  </div>
                  ${renderBattlecardContent(focusLead)}
                  <div class="divider"></div>
                  <button class="btn" style="width:100%" data-generate-proposal="${esc(focusLead.id)}" ${state.aiBusy ? 'disabled' : ''}>
                    ${
                      state.aiBusy?.kind === 'nadia' && state.aiBusy.targetId === focusLead.id
                        ? '<span class="ai-spinner"></span> Nadia Mansour is building the proposal…'
                        : `${icon('file', 13)} Generate Branded PDF Proposal`
                    }
                  </button>
                </div>
              </section>

              <section class="panel" style="margin-top:12px">
                <div class="panel-head">
                  <div>
                    <div class="panel-title">Ziad (AI SDR) · WhatsApp & Email Outreach</div>
                    <div class="panel-caption">${esc(focusLead.company)} · ${esc(focusLead.contact)} · Human-owned send</div>
                  </div>
                  <span class="stage-pill green">1-CLICK</span>
                </div>
                <div class="panel-body">
                  ${renderZiadOutreachWidget(focusLead)}
                </div>
              </section>`
            : ''
        }
      </div>
    </div>
  </div>`;
}

function modalContent() {
  if (!state.modal) return '';
  const store = getStoreState();
  const { user } = getAuthState();
  const isCeo = canPerformCeoAction(user);

  if (state.modal === 'proposal' || state.modal === 'edit-approval') {
    if (!isCeo) return '';
    const a = store.approvals.find((x) => x.id === state.selectedApproval);
    if (!a) return '';
    const isEdit = state.modal === 'edit-approval';
    const status = a.status || 'PENDING';

    return `<div class="modal-backdrop" data-backdrop>
      <section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal-head">
          <div>
            <div class="eyebrow">${isEdit ? 'EDIT PROPOSAL' : `AI PROPOSAL · ${esc(a.id)}`}</div>
            <div class="modal-title" id="modalTitle">${esc(a.title)}</div>
            <div class="modal-subtitle">Submitted by ${esc(a.agent)} · ${esc(a.brand)} · Status: ${esc(status)}</div>
          </div>
          <button class="modal-close" data-close aria-label="Close">${icon('close')}</button>
        </div>
        ${
          isEdit
            ? `<form id="editApprovalForm" data-id="${esc(a.id)}">
                <div class="modal-body">
                  <div class="form-stack">
                    <div class="form-field">
                      <label class="small-note" for="editApprovalTitle">Proposal title</label>
                      <input class="form-control" id="editApprovalTitle" required value="${esc(a.title)}" />
                    </div>
                    <div class="detail-grid">
                      <div class="form-field">
                        <label class="small-note" for="editApprovalBudget">Budget / spend</label>
                        <input class="form-control" id="editApprovalBudget" required value="${esc(a.budget)}" />
                      </div>
                      <div class="form-field">
                        <label class="small-note" for="editApprovalObjective">Objective</label>
                        <input class="form-control" id="editApprovalObjective" required value="${esc(a.objective)}" />
                      </div>
                    </div>
                    <div class="form-field">
                      <label class="small-note" for="editApprovalSummary">Summary</label>
                      <textarea class="form-control" id="editApprovalSummary" rows="2" required>${esc(a.summary)}</textarea>
                    </div>
                    <div class="form-field">
                      <label class="small-note" for="editApprovalRationale">Rationale</label>
                      <textarea class="form-control" id="editApprovalRationale" rows="2" required>${esc(a.rationale)}</textarea>
                    </div>
                    <div class="form-field">
                      <label class="small-note" for="editApprovalNotes">CEO edit notes</label>
                      <textarea class="form-control" id="editApprovalNotes" rows="2" placeholder="Add guidance or conditions for the AI team">${esc(a.editNotes || '')}</textarea>
                    </div>
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-quiet" data-close>Cancel</button>
                  <div class="filter-row">
                    <button type="button" class="btn btn-danger" data-approval-action="reject" data-id="${esc(a.id)}">Reject</button>
                    <button type="submit" class="btn">${icon('check', 12)} Save edits</button>
                    <button type="button" class="btn btn-primary" data-action="save-and-approve" data-id="${esc(a.id)}">${icon('check', 12)} Save & Approve</button>
                  </div>
                </div>
              </form>`
            : `<div class="modal-body">
                <div class="detail-grid">
                  <div class="detail-stat">
                    <div class="detail-stat-label">Objective</div>
                    <div class="detail-stat-value" style="font-size:10px;line-height:1.5">${esc(a.objective)}</div>
                  </div>
                  <div class="detail-stat">
                    <div class="detail-stat-label">Budget / spend</div>
                    <div class="detail-stat-value">${esc(a.budget)}</div>
                  </div>
                </div>
                <div class="proposal-block">
                  <h4>Proposal rationale</h4>
                  <p>${esc(a.rationale)}</p>
                </div>
                <div class="proposal-block">
                  <h4>Recommended deliverables</h4>
                  <ul class="proposal-list">${(a.deliverables || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
                </div>
                ${
                  Array.isArray(a.tasks) && a.tasks.length
                    ? `<div class="proposal-block">
                        <h4>Delegated sprint tasks (launched into Campaign Studio on approval)</h4>
                        <ul class="proposal-list">
                          ${a.tasks
                            .map(
                              (t) =>
                                `<li><strong>${esc(t.ownerAgent)}</strong> (${esc(t.channel)} · ${esc(t.dueDay)}): ${esc(t.title)}</li>`
                            )
                            .join('')}
                        </ul>
                      </div>`
                    : ''
                }
                ${
                  Array.isArray(a.calendarSlots) && a.calendarSlots.length
                    ? `<div class="proposal-block">
                        <h4>Generated Mon–Fri content slots (${esc(a.languageMode || 'Bilingual')})</h4>
                        <ul class="proposal-list">
                          ${a.calendarSlots
                            .map(
                              (s) =>
                                `<li><strong>${esc(s.day)} ${esc(s.timeSlot)} · ${esc(s.channel)}</strong>: ${esc(s.title)} — <em>${esc(s.hook)}</em></li>`
                            )
                            .join('')}
                        </ul>
                      </div>`
                    : ''
                }
                <div class="proposal-block">
                  <h4>Channels & accountability</h4>
                  <p>${esc((a.channels || []).join(' · '))}. External campaign launch, audience communication, and spending remain blocked until the CEO approves.</p>
                </div>
                ${
                  a.decidedBy || a.editNotes
                    ? `<div class="decision-meta">
                        ${a.decidedBy ? `<strong>${esc(status)}</strong> by ${esc(a.decidedBy)} · ${esc(formatTimestamp(a.decidedAt))}` : ''}
                        ${a.editNotes ? `${a.decidedBy ? '<br>' : ''}<b>CEO notes:</b> ${esc(a.editNotes)}` : ''}
                      </div>`
                    : ''
                }
              </div>
              <div class="modal-footer">
                <button class="btn btn-quiet" data-close>Close</button>
                <div class="filter-row">
                  <button class="btn" data-approval-action="edit" data-id="${esc(a.id)}">${icon('edit', 12)} Edit</button>
                  <button class="btn btn-danger" data-approval-action="reject" data-id="${esc(a.id)}">Reject</button>
                  <button class="btn btn-primary" data-approval-action="approve" data-id="${esc(a.id)}">${icon('check', 12)} Approve proposal</button>
                </div>
              </div>`
        }
      </section>
    </div>`;
  }

  if (state.modal === 'generate-calendar') {
    if (!isCeo) return '';
    const isBusy = state.aiBusy?.kind === 'tariq';
    const selectedCalBrand = state.calendarDraft.brand || state.brandCampaignTab;
    const selectedCalLang = state.calendarDraft.languageMode || 'Bilingual EN/AR';
    return `<div class="modal-backdrop" data-backdrop>
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal-head">
          <div>
            <div class="eyebrow">TARIQ HADDAD · CONTENT DIRECTOR</div>
            <div class="modal-title" id="modalTitle">Generate Weekly Content Calendar</div>
            <div class="modal-subtitle">Tariq reads the live Brand Brain and submits a 5-day Mon–Fri calendar to the CEO Approval Queue.</div>
          </div>
          <button class="modal-close" data-close aria-label="Close" ${isBusy ? 'disabled' : ''}>${icon('close')}</button>
        </div>
        <form id="calendarGenForm">
          <div class="modal-body">
            ${state.modalError ? `<div class="auth-error" role="alert">${esc(state.modalError)}</div>` : ''}
            <div class="form-stack">
              <div class="detail-grid">
                <div class="form-field">
                  <label class="small-note" for="calGenBrand">Target Brand</label>
                  <select class="form-control" id="calGenBrand" ${isBusy ? 'disabled' : ''}>
                    ${store.brands
                      .map(
                        (b) =>
                          `<option value="${esc(b.name)}" ${b.name === selectedCalBrand ? 'selected' : ''}>${esc(b.name)}</option>`
                      )
                      .join('')}
                  </select>
                </div>
                <div class="form-field">
                  <label class="small-note" for="calGenLang">Language Mode</label>
                  <select class="form-control" id="calGenLang" ${isBusy ? 'disabled' : ''}>
                    <option value="Bilingual EN/AR" ${selectedCalLang === 'Bilingual EN/AR' ? 'selected' : ''}>Bilingual EN/AR</option>
                    <option value="English" ${selectedCalLang === 'English' ? 'selected' : ''}>English</option>
                    <option value="Lebanese Arabic" ${selectedCalLang === 'Lebanese Arabic' ? 'selected' : ''}>Lebanese Arabic</option>
                  </select>
                </div>
              </div>
              <div class="form-field">
                <label class="small-note" for="calGenTheme">Campaign theme (optional)</label>
                <input class="form-control" id="calGenTheme" value="${esc(state.calendarDraft.theme)}" placeholder="e.g., Q3 Month-End Close Transformation or Fall Academy Registrations" ${isBusy ? 'disabled' : ''} />
              </div>
              <div class="small-note">Once approved in <b>Approvals</b>, the generated slots will populate the Mon–Fri Content Calendar grid for this brand.</div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-quiet" data-close ${isBusy ? 'disabled' : ''}>Cancel</button>
            <button class="btn btn-primary" type="submit" ${isBusy ? 'disabled' : ''}>
              ${isBusy ? '<span class="ai-spinner"></span> Tariq Haddad is crafting the 5-day calendar…' : `${icon('sparkle')} Generate with Tariq`}
            </button>
          </div>
        </form>
      </section>
    </div>`;
  }

  if (state.modal === 'calendar-slot') {
    const slot = state.selectedCalendarSlot;
    if (!slot) return '';
    return `<div class="modal-backdrop" data-backdrop>
      <section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal-head">
          <div>
            <div class="eyebrow">${esc(slot.day)} · ${esc(slot.timeSlot)} · ${esc(slot.channel)}</div>
            <div class="modal-title" id="modalTitle">${esc(slot.title)}</div>
            <div class="modal-subtitle">${esc(state.brandCampaignTab)} · Status: ${esc(slot.status || 'Scheduled')}</div>
          </div>
          <button class="modal-close" data-close aria-label="Close">${icon('close')}</button>
        </div>
        <div class="modal-body">
          <div class="proposal-block" style="margin-top:0">
            <h4>Opening hook</h4>
            <p dir="auto" style="color:#1b2842;font-weight:620">${esc(slot.hook)}</p>
          </div>
          <div class="proposal-block">
            <h4>Full copy</h4>
            <div class="cal-copy-box" dir="auto">${esc(slot.copy)}</div>
          </div>
          <div class="detail-grid">
            <div class="proposal-block" style="margin:0">
              <h4>Call to action (CTA)</h4>
              <p dir="auto">${esc(slot.cta)}</p>
            </div>
            <div class="proposal-block" style="margin:0">
              <h4>Visual asset brief</h4>
              <p>${esc(slot.visualBrief)}</p>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-quiet" data-close>Close</button>
          <button class="btn btn-primary" data-action="copy-cal-slot">${icon('copy', 12)} Copy Full Post & CTA</button>
        </div>
      </section>
    </div>`;
  }

  if (state.modal === 'proposal-pdf') {
    const p = state.selectedProposal;
    if (!p) return '';
    const totalUsd = Number(p.totalUsd) || (p.pricingBreakdown || []).reduce((s, r) => s + (Number(r.usdAmount) || 0), 0);
    const isPdfBusy = state.aiBusy?.kind === 'pdf';

    return `<div class="modal-backdrop" data-backdrop>
      <section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal-head">
          <div>
            <div class="eyebrow">NADIA MANSOUR · BRANDED CLIENT PROPOSAL</div>
            <div class="modal-title" id="modalTitle">${esc(p.proposalTitle)}</div>
            <div class="modal-subtitle">Saved on ${esc(p.company)} (${esc(p.id)}) · Ready for direct PDF export</div>
          </div>
          <button class="modal-close" data-close aria-label="Close">${icon('close')}</button>
        </div>
        <div class="modal-body">
          <article class="proposal-doc" id="proposalPrintDoc">
            <header class="proposal-doc-header">
              <div>
                <img class="proposal-doc-logo" src="/public/assets/images/vescio-logo-cropped.webp" alt="Vescio" />
                <div style="font-size:9px;color:#93d7d3;letter-spacing:.12em;text-transform:uppercase;margin-top:4px">${esc(p.brand)} · Commercial Proposal</div>
              </div>
              <div class="proposal-doc-meta">
                <strong>${esc(p.id)}</strong>
                <div>Prepared ${esc(formatTimestamp(p.createdAt))}</div>
                <div>Author: ${esc(p.preparedBy || 'Nadia Mansour')}</div>
              </div>
            </header>
            <div class="proposal-doc-body">
              <h2 class="proposal-doc-title">${esc(p.proposalTitle)}</h2>
              <div class="proposal-doc-sub">Prepared exclusively for ${esc(p.company)} · Attention: ${esc(p.contact)} (${esc(p.contactTitle || 'Decision Maker')})</div>

              <div class="proposal-client-strip">
                <div>
                  <div class="fact-label">Client</div>
                  <div class="fact-value" style="font-weight:650">${esc(p.company)}</div>
                </div>
                <div>
                  <div class="fact-label">Decision Maker</div>
                  <div class="fact-value">${esc(p.contact)}</div>
                </div>
                <div>
                  <div class="fact-label">Recommended Solution</div>
                  <div class="fact-value" style="font-weight:650">${esc(p.product)}</div>
                </div>
                <div>
                  <div class="fact-label">Investment Total</div>
                  <div class="fact-value" style="font-weight:700;color:#078c88">${esc(fullCurrency(totalUsd))}</div>
                </div>
              </div>

              <div class="proposal-section">
                <h3>Executive Summary</h3>
                <p>${esc(p.executiveSummary)}</p>
              </div>

              <div class="detail-grid" style="margin-bottom:16px">
                <div class="proposal-section" style="margin-bottom:0">
                  <h3>Problem Statement</h3>
                  <p>${esc(p.problemStatement)}</p>
                </div>
                <div class="proposal-section" style="margin-bottom:0">
                  <h3>Proposed Solution</h3>
                  <p>${esc(p.proposedSolution)}</p>
                </div>
              </div>

              <div class="proposal-section">
                <h3>Core Deliverables</h3>
                <ul class="proposal-list">
                  ${(p.deliverables || []).map((d) => `<li>${esc(d)}</li>`).join('')}
                </ul>
              </div>

              <div class="proposal-section">
                <h3>Commercial Pricing Breakdown</h3>
                <table class="proposal-table">
                  <thead>
                    <tr>
                      <th>Scope Item</th>
                      <th>Notes</th>
                      <th class="num">USD</th>
                      ${state.showLbpPricing ? '<th class="num">LBP Ref (89,500)</th>' : ''}
                    </tr>
                  </thead>
                  <tbody>
                    ${(p.pricingBreakdown || [])
                      .map(
                        (row) => `<tr>
                          <td style="font-weight:620">${esc(row.item)}</td>
                          <td>${esc(row.notes)}</td>
                          <td class="num">${esc(fullCurrency(row.usdAmount))}</td>
                          ${state.showLbpPricing ? `<td class="num">${esc(formatLbp(row.usdAmount))}</td>` : ''}
                        </tr>`
                      )
                      .join('')}
                    <tr class="total-row">
                      <td colspan="2">Total Commercial Investment</td>
                      <td class="num">${esc(fullCurrency(totalUsd))}</td>
                      ${state.showLbpPricing ? `<td class="num">${esc(formatLbp(totalUsd))}</td>` : ''}
                    </tr>
                  </tbody>
                </table>
              </div>

              <div class="proposal-section">
                <h3>Implementation Timeline</h3>
                <ul class="proposal-list">
                  ${(p.timelineWeeks || []).map((w) => `<li>${esc(w)}</li>`).join('')}
                </ul>
              </div>

              <div class="proposal-section" style="margin-bottom:0">
                <h3>Next Steps</h3>
                <p>${esc(p.nextSteps)}</p>
              </div>

              <footer class="proposal-doc-footer">
                <span>Vescio Growth OS · ${esc(p.brand)}</span>
                <span>Confidential commercial proposal · Valid 30 days</span>
              </footer>
            </div>
          </article>
        </div>
        <div class="modal-footer">
          <label class="small-note" style="display:flex;align-items:center;gap:6px;cursor:pointer">
            <input type="checkbox" id="toggleLbpPricing" ${state.showLbpPricing ? 'checked' : ''} />
            Include LBP reference (89,500)
          </label>
          <div class="filter-row">
            <button class="btn btn-quiet" data-close>Close</button>
            <button class="btn btn-primary" data-action="download-proposal-pdf" ${isPdfBusy ? 'disabled' : ''}>
              ${isPdfBusy ? '<span class="ai-spinner"></span> Exporting PDF…' : `${icon('download', 13)} Download PDF`}
            </button>
          </div>
        </div>
      </section>
    </div>`;
  }

  if (state.modal === 'edit-agent') {
    if (!isCeo) return '';
    const agent = store.aiEmployees.find((e) => e.id === state.selectedAgentId);
    if (!agent) return '';
    return `<div class="modal-backdrop" data-backdrop>
      <section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal-head">
          <div style="display:flex;gap:11px;align-items:center">
            <span class="agent-avatar large ${safeTone(agent.tone)}">${esc(agent.initials)}</span>
            <div>
              <div class="eyebrow">AI DEPARTMENT ROSTER · EDIT IDENTITY</div>
              <div class="modal-title" id="modalTitle">${esc(agent.name)}</div>
              <div class="modal-subtitle">Update functional mandate, KPI, decision bias, permissions, and operator state.</div>
            </div>
          </div>
          <button class="modal-close" data-close aria-label="Close">${icon('close')}</button>
        </div>
        <form id="editAgentForm" data-id="${esc(agent.id)}">
          <div class="modal-body">
            <div class="form-stack">
              <div class="detail-grid">
                <div class="form-field">
                  <label class="small-note" for="agentRole">Role</label>
                  <input class="form-control" id="agentRole" required value="${esc(agent.role)}" />
                </div>
                <div class="form-field">
                  <label class="small-note" for="agentStatus">Operator status</label>
                  <select class="form-control" id="agentStatus">
                    <option value="ACTIVE" ${(agent.status || 'ACTIVE') === 'ACTIVE' ? 'selected' : ''}>ACTIVE · Operating</option>
                    <option value="PAUSED" ${agent.status === 'PAUSED' ? 'selected' : ''}>PAUSED · Standby</option>
                  </select>
                </div>
              </div>
              <div class="form-field">
                <label class="small-note" for="agentMandate">Core mandate</label>
                <textarea class="form-control" id="agentMandate" rows="3" required>${esc(agent.mandate)}</textarea>
              </div>
              <div class="detail-grid">
                <div class="form-field">
                  <label class="small-note" for="agentKpi">Core KPI</label>
                  <input class="form-control" id="agentKpi" required value="${esc(agent.kpi)}" />
                </div>
                <div class="form-field">
                  <label class="small-note" for="agentBias">Decision bias</label>
                  <input class="form-control" id="agentBias" required value="${esc(agent.bias)}" />
                </div>
              </div>
              <div class="form-field">
                <label class="small-note" for="agentPermissions">System permissions (comma-separated)</label>
                <input class="form-control" id="agentPermissions" required value="${esc((agent.permissions || []).join(', '))}" />
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-quiet" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary">${icon('check', 12)} Save AI Identity</button>
          </div>
        </form>
      </section>
    </div>`;
  }

  if (state.modal === 'edit-brand') {
    if (!isCeo) return '';
    const brand = store.brands.find((b) => b.id === state.selectedBrandId);
    if (!brand) return '';
    return `<div class="modal-backdrop" data-backdrop>
      <section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal-head">
          <div>
            <div class="eyebrow">BRAND BRAIN GUARDRAILS</div>
            <div class="modal-title" id="modalTitle">Edit ${esc(brand.name)}</div>
            <div class="modal-subtitle">Changes immediately propagate across Command Center, Campaign Studio, and all live Gemini agents.</div>
          </div>
          <button class="modal-close" data-close aria-label="Close">${icon('close')}</button>
        </div>
        <form id="editBrandForm" data-id="${esc(brand.id)}">
          <div class="modal-body">
            <div class="form-stack">
              <div class="form-field">
                <label class="small-note" for="brandDescription">Positioning summary</label>
                <textarea class="form-control" id="brandDescription" rows="2" required>${esc(brand.description)}</textarea>
              </div>
              <div class="form-field">
                <label class="small-note" for="brandProducts">Products (one per line or comma-separated)</label>
                <textarea class="form-control" id="brandProducts" rows="3" required>${esc((brand.products || []).join('\n'))}</textarea>
              </div>
              <div class="detail-grid">
                <div class="form-field">
                  <label class="small-note" for="brandIcp">Target ICP</label>
                  <input class="form-control" id="brandIcp" required value="${esc(brand.icp)}" />
                </div>
                <div class="form-field">
                  <label class="small-note" for="brandTone">Tone of voice</label>
                  <input class="form-control" id="brandTone" required value="${esc(brand.tone)}" />
                </div>
              </div>
              <div class="form-field">
                <label class="small-note" for="brandTiers">Pricing tiers (comma-separated)</label>
                <input class="form-control" id="brandTiers" required value="${esc((brand.pricingTiers || []).join(', '))}" />
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-quiet" data-close>Cancel</button>
            <button type="submit" class="btn btn-primary">${icon('check', 12)} Save Brand Brain</button>
          </div>
        </form>
      </section>
    </div>`;
  }

  if (state.modal === 'firebase-config') {
    if (user && !isCeo) return '';
    const fb = getFirebaseState();
    const isFirebase = fb.mode === 'firebase';
    const currentJson = fb.config ? JSON.stringify(fb.config, null, 2) : '';

    return `<div class="modal-backdrop" data-backdrop>
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal-head">
          <div>
            <div class="eyebrow">PERSISTENCE & CLOUD SYNC</div>
            <div class="modal-title" id="modalTitle">${isFirebase ? 'Manage Firebase Connection' : 'Connect Firebase (Firestore + Auth)'}</div>
            <div class="modal-subtitle">Paste your Firebase Web App JSON config. Leave blank to continue running in Local Persistence Mode.</div>
          </div>
          <button class="modal-close" data-close aria-label="Close">${icon('close')}</button>
        </div>
        <form id="firebaseConfigForm">
          <div class="modal-body">
            ${state.modalError ? `<div class="auth-error" role="alert">${esc(state.modalError)}</div>` : ''}
            <div class="form-stack">
              <div class="form-field">
                <label class="small-note" for="firebaseConfigJson">Firebase Web Config JSON</label>
                <textarea class="form-control code-textarea" id="firebaseConfigJson" rows="8" placeholder='{\n  "apiKey": "YOUR_API_KEY",\n  "authDomain": "your-project.firebaseapp.com",\n  "projectId": "your-project",\n  "appId": "1:123:web:abc"\n}'>${esc(currentJson)}</textarea>
              </div>
              <div class="small-note">
                Stored locally in <code>localStorage('vescio_firebase_config')</code>. Collections used: <code>brands</code>, <code>ai_employees</code>, <code>approval_queue</code>, <code>crm_leads</code>, <code>crm_activities</code>, <code>campaigns</code>.
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <div class="filter-row">
              ${
                isFirebase
                  ? `<button type="button" class="btn btn-danger" data-action="disconnect-firebase">Disconnect</button>`
                  : `<button type="button" class="btn btn-quiet" data-action="reset-local-store">Reset seed data</button>`
              }
            </div>
            <div class="filter-row">
              <button type="button" class="btn btn-quiet" data-close>Close</button>
              <button type="submit" class="btn btn-primary">${icon('check', 12)} Save & Connect</button>
            </div>
          </div>
        </form>
      </section>
    </div>`;
  }

  if (state.modal === 'lead') {
    const l = store.leads.find((x) => x.id === state.selectedLead);
    if (!l) return '';
    const savedProposals = Array.isArray(l.proposals) ? l.proposals : [];
    const isNadiaBusy = state.aiBusy?.kind === 'nadia' && state.aiBusy.targetId === l.id;
    const editable = canEditLead(user, l);
    const unassigned = isLeadUnassigned(l);
    const sla = evaluateLeadSla(l);

    return `<div class="modal-backdrop" data-backdrop>
      <section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal-head">
          <div style="display:flex;gap:11px;align-items:center">
            <span class="company-logo" style="width:40px;height:40px;font-size:11px">${esc(l.initials)}</span>
            <div>
              <div class="eyebrow">DEAL 360° · ${esc(l.id)} ${sla.isBreach ? `· SLA BREACH (${sla.hoursOverdue}H OVERDUE)` : ''}</div>
              <div class="modal-title" id="modalTitle">${esc(l.company)}</div>
              <div class="modal-subtitle">${esc(l.contact)} · ${esc(l.title)} · ${esc(l.brand)} · Last touched ${esc(formatTimestamp(l.lastTouchedAt) || 'Unrecorded')}</div>
            </div>
          </div>
          <button class="modal-close" data-close aria-label="Close">${icon('close')}</button>
        </div>
        <div class="modal-body">
          ${state.modalError ? `<div class="auth-error" role="alert">${esc(state.modalError)}</div>` : ''}
          ${
            !editable
              ? `<div style="margin-bottom:12px"><span class="rbac-lock-note">Assigned to ${esc(l.rep)} · View-only access (Salesmen can edit own or unassigned leads)</span></div>`
              : unassigned && !isCeo
              ? `<div style="margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--blue-soft);padding:9px 11px;border-radius:9px">
                  <span class="small-note" style="color:#165d5a">This lead is currently unassigned. Claim it to add it to your Field Portal queue.</span>
                  <button type="button" class="btn btn-sm btn-primary" data-claim-lead="${esc(l.id)}">Claim Lead</button>
                </div>`
              : ''
          }
          <div class="detail-grid">
            <div class="detail-stat">
              <div class="detail-stat-label">AI lead score</div>
              <div class="detail-stat-value"><span class="score ${Number(l.score) < 75 ? 'medium' : ''}" style="font-size:17px">${esc(l.score)}</span> <span style="font-size:9px;color:#8d97a6">/ 100 · ${Number(l.score) >= 85 ? 'Strong fit' : 'Qualified fit'}</span></div>
            </div>
            <div class="detail-stat">
              <div class="detail-stat-label">Pipeline Stage (Quick Move)</div>
              <div style="margin-top:5px">
                <select class="form-control" id="dealStageSelect" data-stage-lead="${esc(l.id)}" ${editable ? '' : 'disabled'}>
                  ${PIPELINE_STAGES.map((st) => `<option value="${esc(st)}" ${l.stage === st ? 'selected' : ''}>${esc(st)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="detail-stat">
              <div class="detail-stat-label">Recommended product</div>
              <div class="detail-stat-value">${esc(l.product)} · ${esc(l.brand)}</div>
            </div>
            <div class="detail-stat">
              <div class="detail-stat-label">Decision-maker contact</div>
              <div class="detail-stat-value" style="font-size:10px;font-weight:550">${esc(l.email)}<br>${esc(l.phone)}</div>
            </div>
          </div>

          <form class="proposal-block" id="editLeadForm" data-id="${esc(l.id)}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px">
              <h4 style="margin:0">Deal details & rep ownership</h4>
              ${editable ? `<button type="submit" class="btn btn-sm btn-primary">${icon('check', 11)} Save changes</button>` : '<span class="small-note">Locked</span>'}
            </div>
            <div class="detail-grid" style="margin-bottom:8px">
              <div class="form-field">
                <label class="small-note" for="editLeadValue">Deal value (USD)</label>
                <input class="form-control" id="editLeadValue" type="number" min="0" step="500" value="${esc(l.value)}" ${editable ? '' : 'disabled'} />
              </div>
              <div class="form-field">
                <label class="small-note" for="editLeadFollowUp">Next follow-up date</label>
                <input class="form-control" id="editLeadFollowUp" type="date" value="${esc(l.nextFollowUpDate || '')}" ${editable ? '' : 'disabled'} />
              </div>
            </div>
            <div class="detail-grid" style="margin-bottom:8px">
              <div class="form-field">
                <label class="small-note" for="editLeadRep">Assigned rep ${isCeo ? '(CEO can reassign)' : '(CEO manages reassignments)'}</label>
                <select class="form-control" id="editLeadRep" ${isCeo ? '' : 'disabled'}>
                  ${SALES_REPS.map(
                    (r) => `<option value="${esc(r.owner)}" ${l.owner === r.owner ? 'selected' : ''}>${esc(r.rep)} (${esc(r.owner)})</option>`
                  ).join('')}
                </select>
              </div>
              <div class="form-field">
                <label class="small-note" for="editLeadTask">Next follow-up task</label>
                <input class="form-control" id="editLeadTask" value="${esc(l.followUpTask || '')}" placeholder="Next commercial step" ${editable ? '' : 'disabled'} />
              </div>
            </div>
            <div class="form-field">
              <label class="small-note" for="editLeadPain">Client pain points</label>
              <textarea class="form-control" id="editLeadPain" rows="2" ${editable ? '' : 'disabled'}>${esc(l.pain)}</textarea>
            </div>
          </form>

          <div class="detail-grid">
            <div>
              <div class="proposal-block" style="margin-top:0">
                <h4>Nadia Mansour · Pre-meeting battlecard</h4>
                ${renderBattlecardContent(l)}
              </div>
              <div class="proposal-block">
                <h4>Interaction timeline</h4>
                <div class="timeline">
                  ${(l.timeline || [])
                    .map(
                      (t, i) => `<div class="timeline-item">
                        <span class="timeline-dot">${i + 1}</span>
                        <div class="timeline-copy">
                          <strong>${esc(t[0])}</strong><br>${esc(t[1])}
                          <div class="timeline-time">${esc(t[2])}</div>
                        </div>
                      </div>`
                    )
                    .join('')}
                </div>
              </div>
            </div>
            <div>
              <div class="proposal-block" style="margin-top:0">
                <h4>Ziad (AI SDR) · WhatsApp & Email Outreach</h4>
                ${renderZiadOutreachWidget(l, 'modal')}
              </div>
              <div class="proposal-block">
                <h4>Nadia Mansour · Commercial Proposals</h4>
                <p style="margin-bottom:9px">Generate a branded PDF proposal grounded in this deal's pain points and ${esc(l.brand)} pricing tiers.</p>
                <button class="btn btn-sm btn-primary" data-generate-proposal="${esc(l.id)}" ${state.aiBusy ? 'disabled' : ''}>
                  ${isNadiaBusy ? '<span class="ai-spinner"></span> Nadia Mansour is building…' : `${icon('sparkle', 12)} Generate AI Proposal`}
                </button>
                ${
                  savedProposals.length
                    ? `<div style="margin-top:10px">
                        <div class="small-note" style="margin-bottom:4px">Saved proposals (${savedProposals.length})</div>
                        ${savedProposals
                          .slice(0, 3)
                          .map(
                            (pr) => `<div class="saved-proposal-row">
                              <div style="min-width:0">
                                <div style="font-size:9.5px;font-weight:650;color:#2e3a50;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(pr.proposalTitle)}</div>
                                <div class="small-note">${esc(pr.id)} · ${esc(fullCurrency(pr.totalUsd))}</div>
                              </div>
                              <button class="btn btn-sm" data-open-saved-proposal="${esc(pr.id)}" data-lead-id="${esc(l.id)}">${icon('file', 11)} Preview PDF</button>
                            </div>`
                          )
                          .join('')}
                      </div>`
                    : ''
                }
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-quiet" data-close>Close</button>
          <div class="filter-row">
            <button class="btn" data-route="/field">${icon('edit', 12)} Open Field Portal</button>
            <button class="btn btn-primary" data-generate-proposal="${esc(l.id)}" ${state.aiBusy ? 'disabled' : ''}>
              ${isNadiaBusy ? '<span class="ai-spinner"></span> Building proposal…' : `${icon('sparkle', 12)} Generate AI Proposal`}
            </button>
          </div>
        </div>
      </section>
    </div>`;
  }

  if (state.modal === 'new-brief') {
    if (!isCeo) return '';
    const isBusy = state.aiBusy?.kind === 'elena';
    const allProducts = store.brands.flatMap((b) => (b.products || []).map((p) => p.split(' · ')[0].trim()));
    const uniqueProducts = [...new Set(allProducts)];
    const selectedBriefBrand = state.briefDraft.brand || (state.brand !== 'All Brands' ? state.brand : 'Vescio AI');

    return `<div class="modal-backdrop" data-backdrop>
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal-head">
          <div>
            <div class="eyebrow">ELENA VANCE · CMO SPRINT PLANNER</div>
            <div class="modal-title" id="modalTitle">Plan a weekly growth sprint.</div>
            <div class="modal-subtitle">Elena drafts a structured sprint with delegated tasks and submits it to the CEO Approval Queue.</div>
          </div>
          <button class="modal-close" data-close aria-label="Close" ${isBusy ? 'disabled' : ''}>${icon('close')}</button>
        </div>
        <form id="briefForm">
          <div class="modal-body">
            ${state.modalError ? `<div class="auth-error" role="alert">${esc(state.modalError)}</div>` : ''}
            <div class="form-stack">
              <div class="detail-grid">
                <div class="form-field">
                  <label class="small-note" for="briefBrand">Target Brand</label>
                  <select class="form-control" id="briefBrand" ${isBusy ? 'disabled' : ''}>
                    ${store.brands
                      .map((b) => `<option value="${esc(b.name)}" ${b.name === selectedBriefBrand ? 'selected' : ''}>${esc(b.name)}</option>`)
                      .join('')}
                  </select>
                </div>
                <div class="form-field">
                  <label class="small-note" for="briefProduct">Focus Product (optional)</label>
                  <select class="form-control" id="briefProduct" ${isBusy ? 'disabled' : ''}>
                    <option value="">Auto-select best fit</option>
                    ${uniqueProducts
                      .map((p) => `<option value="${esc(p)}" ${p === state.briefDraft.product ? 'selected' : ''}>${esc(p)}</option>`)
                      .join('')}
                  </select>
                </div>
              </div>
              <div class="form-field">
                <label class="small-note" for="briefGoal">Strategic Goal / Objective</label>
                <input class="form-control" id="briefGoal" required value="${esc(state.briefDraft.goal)}" placeholder="e.g., Generate 15 qualified Vescio Nexus ERP demos from Gulf distributors" ${isBusy ? 'disabled' : ''} />
              </div>
              <div class="form-field">
                <label class="small-note" for="briefBudget">Budget guardrail (optional)</label>
                <input class="form-control" id="briefBudget" value="${esc(state.briefDraft.budget)}" placeholder="e.g., $6,000 or Organic + SDR outreach only" ${isBusy ? 'disabled' : ''} />
              </div>
              <div class="form-field">
                <label class="small-note" for="briefContext">Audience or CEO direction (optional)</label>
                <textarea class="form-control" id="briefContext" rows="3" placeholder="Key positioning angle, target segment, or constraints for Elena Vance" ${isBusy ? 'disabled' : ''}>${esc(state.briefDraft.context)}</textarea>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-quiet" data-close ${isBusy ? 'disabled' : ''}>Cancel</button>
            <button class="btn btn-primary" type="submit" ${isBusy ? 'disabled' : ''}>
              ${isBusy ? '<span class="ai-spinner"></span> Elena Vance is drafting the sprint…' : `${icon('sparkle')} Plan Sprint with Elena`}
            </button>
          </div>
        </form>
      </section>
    </div>`;
  }

  if (state.modal === 'new-lead') {
    const productOptions = store.brands.flatMap((b) =>
      (b.products || []).map((p) => p.split(' · ')[0].trim())
    );
    const uniqueProducts = [
      ...new Set(
        productOptions.length
          ? productOptions
          : ['Vescio Nexus', 'Vescio Pulse', 'Veleron BI', 'Vescio Vector', 'Aureon Coach', 'DOAT']
      )
    ];

    return `<div class="modal-backdrop" data-backdrop>
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal-head">
          <div>
            <div class="eyebrow">CRM · NEW OPPORTUNITY</div>
            <div class="modal-title" id="modalTitle">Capture a new opportunity</div>
            <div class="modal-subtitle">Persists immediately to the CRM pipeline and updates Command Center KPIs.</div>
          </div>
          <button class="modal-close" data-close aria-label="Close">${icon('close')}</button>
        </div>
        <form id="leadForm">
          <div class="modal-body">
            <div class="form-stack">
              <div class="form-field">
                <label class="small-note" for="leadCompany">Company</label>
                <input class="form-control" id="leadCompany" required placeholder="Company name" />
              </div>
              <div class="form-field">
                <label class="small-note" for="leadContact">Decision-maker (Name, Title)</label>
                <input class="form-control" id="leadContact" required placeholder="e.g., Karim Mansour, Operations Director" />
              </div>
              <div class="detail-grid">
                <div class="form-field">
                  <label class="small-note" for="leadBrand">Brand</label>
                  <select class="form-control" id="leadBrand">
                    ${store.brands.map((b) => `<option value="${esc(b.name)}">${esc(b.name)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-field">
                  <label class="small-note" for="leadProduct">Product</label>
                  <select class="form-control" id="leadProduct">
                    ${uniqueProducts.map((p) => `<option value="${esc(p)}">${esc(p)}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="form-field">
                <label class="small-note" for="leadValue">Estimated deal value (USD)</label>
                <input class="form-control" id="leadValue" type="number" min="1000" step="500" value="30000" required />
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-quiet" data-close>Cancel</button>
            <button class="btn btn-primary" type="submit">${icon('plus')} Add lead</button>
          </div>
        </form>
      </section>
    </div>`;
  }

  if (state.modal === 'maya-import') {
    const mi = state.mayaImport;
    const isBusyMaya = state.aiBusy?.kind === 'maya';
    const isCeo = canPerformCeoAction(user);
    const repOptions = isCeo
      ? SALES_REPS
      : [
          { owner: 'UN', rep: 'Unassigned', uid: '' },
          { owner: user?.repCode || 'SR', rep: `${user?.name || 'Me'} (Myself)`, uid: user?.uid || '' }
        ];

    const parsedList = mi.parsed || [];
    const dupCount = parsedList.filter((l) => l.isDuplicate).length;
    const freshCount = parsedList.length - dupCount;

    if (Array.isArray(mi.scored) && mi.scored.length) {
      const tierA = mi.scored.filter((l) => l.tier === 'A').length;
      const tierB = mi.scored.filter((l) => l.tier === 'B').length;
      const tierC = mi.scored.filter((l) => l.tier === 'C').length;
      const selectedLeads = mi.scored.filter((l) => Boolean(mi.selectedMap[l.index]));

      return `<div class="modal-backdrop" data-backdrop>
        <section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
          <div class="modal-head">
            <div style="display:flex;align-items:center;gap:10px">
              <span class="agent-avatar violet">ML</span>
              <div>
                <div class="modal-title" id="modalTitle">Maya Lin ICP Scoring Results · ${mi.scored.length} leads</div>
                <div class="modal-subtitle">Review AI scores, tier badges, and brand routing before pushing selected prospects to CRM.</div>
              </div>
            </div>
            <button class="modal-close" data-close aria-label="Close" ${state.aiBusy ? 'disabled' : ''}>${icon('close')}</button>
          </div>
          <div class="modal-body">
            ${state.modalError ? `<div class="auth-error" style="margin-bottom:10px">${esc(state.modalError)}</div>` : ''}
            <div class="maya-summary-bar">
              <span class="tier-badge tier-a">Tier A · ${tierA}</span>
              <span class="tier-badge tier-b">Tier B · ${tierB}</span>
              <span class="tier-badge tier-c">Tier C · ${tierC}</span>
              ${dupCount ? `<span class="sla-badge">${dupCount} Duplicate${dupCount === 1 ? '' : 's'} Flagged</span>` : ''}
              <span class="meta-tag" style="margin-left:auto"><strong>${selectedLeads.length}</strong> selected for CRM</span>
            </div>
            <div class="maya-toolbar">
              <div class="filter-row">
                <button type="button" class="btn btn-sm" data-action="maya-select-preset" data-preset="ab">Select Tier A & B (New)</button>
                <button type="button" class="btn btn-sm" data-action="maya-select-preset" data-preset="all-new">Select All New</button>
                <button type="button" class="btn btn-sm btn-quiet" data-action="maya-select-preset" data-preset="none">Clear</button>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <label class="small-note" for="mayaRepAssign">Assign rep:</label>
                <select class="filter-select" id="mayaRepAssign">
                  ${repOptions
                    .map(
                      (r) =>
                        `<option value="${esc(r.owner)}" ${mi.repOwnerCode === r.owner ? 'selected' : ''}>${esc(r.rep)}</option>`
                    )
                    .join('')}
                </select>
              </div>
            </div>
            <div class="table-wrap maya-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th style="width:30px">Pick</th>
                    <th>Prospect</th>
                    <th>Brand & Product</th>
                    <th>Score / Tier</th>
                    <th>Est. Value</th>
                    <th>Pain Hypothesis & Rationale</th>
                  </tr>
                </thead>
                <tbody>
                  ${mi.scored
                    .map((row) => {
                      const checked = Boolean(mi.selectedMap[row.index]);
                      const tierClass = row.tier === 'A' ? 'tier-a' : row.tier === 'B' ? 'tier-b' : 'tier-c';
                      return `<tr class="${row.isDuplicate ? 'maya-dup-row' : ''}">
                        <td>
                          <input type="checkbox" data-maya-check="${row.index}" ${checked ? 'checked' : ''} aria-label="Select ${esc(row.company)}" />
                        </td>
                        <td>
                          <div class="table-company">${esc(row.company)}</div>
                          <div class="table-sub">${esc([row.contact, row.industry, row.city].filter(Boolean).join(' · ') || 'B2B Prospect')}</div>
                          ${row.isDuplicate ? `<span class="sla-badge" style="margin-top:4px">DUPLICATE · ${esc(row.duplicateReason)}</span>` : ''}
                        </td>
                        <td>
                          <span class="brand-label ${row.recommendedBrand === 'Vescio Sports' ? 'sports' : ''}">${esc(row.recommendedBrand)}</span>
                          <div class="table-sub" style="margin-top:3px">${esc(row.recommendedProduct)}</div>
                        </td>
                        <td>
                          <div style="display:flex;align-items:center;gap:6px">
                            <span class="tier-badge ${tierClass}">Tier ${esc(row.tier)}</span>
                            <span class="score ${row.score < 70 ? 'medium' : ''}">${row.score}</span>
                          </div>
                          <div class="table-sub" style="margin-top:3px">${row.tier === 'C' ? '→ New Lead' : '→ AI Qualified'}</div>
                        </td>
                        <td class="table-company">${esc(fullCurrency(row.estimatedValueUsd))}</td>
                        <td style="max-width:260px">
                          <div style="font-size:9.5px;color:#2c394f;line-height:1.45">${esc(row.painHypothesis)}</div>
                          <div class="table-sub" style="margin-top:3px">${esc(row.fitRationale)}</div>
                        </td>
                      </tr>`;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-quiet" data-action="maya-reset-scored" ${state.aiBusy ? 'disabled' : ''}>Back to Input</button>
            <button type="button" class="btn btn-quiet" data-close ${state.aiBusy ? 'disabled' : ''}>Cancel</button>
            <button type="button" class="btn btn-primary" data-action="push-maya-leads" ${!selectedLeads.length || state.aiBusy ? 'disabled' : ''}>
              ${icon('check', 13)} Push Selected to CRM (${selectedLeads.length})
            </button>
          </div>
        </section>
      </div>`;
    }

    return `<div class="modal-backdrop" data-backdrop>
      <section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal-head">
          <div style="display:flex;align-items:center;gap:10px">
            <span class="agent-avatar violet">ML</span>
            <div>
              <div class="modal-title" id="modalTitle">Import & Score Leads · Maya Lin</div>
              <div class="modal-subtitle">Upload a .csv or .json export or paste B2B rows. Duplicates against CRM are flagged before AI scoring.</div>
            </div>
          </div>
          <button class="modal-close" data-close aria-label="Close" ${state.aiBusy ? 'disabled' : ''}>${icon('close')}</button>
        </div>
        <div class="modal-body">
          ${state.modalError ? `<div class="auth-error" style="margin-bottom:10px">${esc(state.modalError)}</div>` : ''}
          <div class="maya-upload-bar">
            <label class="btn btn-sm" for="mayaFileInput" style="cursor:pointer">
              ${icon('upload', 12)} Choose .csv or .json File
            </label>
            <input type="file" id="mayaFileInput" accept=".csv,.json,.txt,text/csv,application/json" style="display:none" ${isBusyMaya ? 'disabled' : ''} />
            <span class="small-note">${mi.fileName ? `Loaded file: <strong>${esc(mi.fileName)}</strong>` : 'Supports standard B2B exports (company, industry, city, phone, email, website, notes)'}</span>
            ${mi.rawText ? `<button type="button" class="btn btn-sm btn-quiet" style="margin-left:auto" data-action="maya-clear-input" ${isBusyMaya ? 'disabled' : ''}>Clear</button>` : ''}
          </div>
          <div class="form-field" style="margin-top:10px">
            <label class="small-note" for="mayaRawInput">Or paste CSV / JSON / newline-separated prospect rows</label>
            <textarea class="form-control" id="mayaRawInput" rows="7" style="font-family:var(--font-mono);font-size:9.5px" placeholder="company,industry,city,phone,email,notes&#10;Cedar Medical Center,Healthcare,Beirut,+961 3 555 112,ops@cedarmed.lb,High WhatsApp appointment volume&#10;Gulf Youth Football Academy,Sports Academy,Dubai,+971 50 442 8890,director@gyfa.ae,Needs player performance tracking" ${isBusyMaya ? 'disabled' : ''}>${esc(mi.rawText)}</textarea>
          </div>
          <div id="mayaParseSummary" class="maya-summary-bar" style="margin-top:10px">
            ${
              parsedList.length
                ? `<span class="stage-pill blue">${parsedList.length} lead${parsedList.length === 1 ? '' : 's'} ready</span>
                   <span class="stage-pill green">${freshCount} new</span>
                   ${dupCount ? `<span class="sla-badge">${dupCount} duplicate${dupCount === 1 ? '' : 's'} flagged</span>` : '<span class="meta-tag">0 CRM duplicates</span>'}
                   ${mi.truncated ? `<span class="meta-tag">Showing first 60 of ${mi.totalDetected}</span>` : ''}`
                : '<span class="small-note">Upload a file or paste rows above to preview parsed prospects and run CRM deduplication.</span>'
            }
          </div>
          ${
            parsedList.length
              ? `<div class="table-wrap maya-preview-wrap" style="margin-top:10px">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Company</th>
                        <th>Industry / City</th>
                        <th>Contact Info</th>
                        <th>Dedup Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${parsedList
                        .slice(0, 12)
                        .map(
                          (row) => `<tr class="${row.isDuplicate ? 'maya-dup-row' : ''}">
                          <td>${row.index + 1}</td>
                          <td class="table-company">${esc(row.company)}</td>
                          <td class="table-sub">${esc([row.industry, row.city].filter(Boolean).join(' · ') || '—')}</td>
                          <td class="table-sub">${esc([row.phone, row.email].filter(Boolean).join(' · ') || '—')}</td>
                          <td>${
                            row.isDuplicate
                              ? `<span class="sla-badge">DUPLICATE · ${esc(row.duplicateReason)}</span>`
                              : '<span class="stage-pill green">New</span>'
                          }</td>
                        </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table>
                  ${parsedList.length > 12 ? `<div class="small-note" style="padding:8px 12px">…and ${parsedList.length - 12} more rows ready for chunked AI scoring (15 per batch).</div>` : ''}
                </div>`
              : ''
          }
          ${
            isBusyMaya
              ? `<div class="ai-status-banner" style="margin-top:10px">
                  <span class="ai-spinner dark"></span>
                  <span>${esc(mi.progressText || 'Maya Lin is scoring prospects against both Brand Brains…')}</span>
                </div>`
              : ''
          }
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-quiet" data-close ${isBusyMaya ? 'disabled' : ''}>Cancel</button>
          <button type="button" class="btn btn-primary" data-action="run-maya-score" id="mayaScoreBtn" ${!parsedList.length || state.aiBusy ? 'disabled' : ''}>
            ${isBusyMaya ? '<span class="ai-spinner"></span> Scoring with Maya Lin…' : `${icon('sparkle', 13)} Score with Maya Lin (${parsedList.length})`}
          </button>
        </div>
      </section>
    </div>`;
  }

  if (state.modal === 'david-audit') {
    if (!isCeo) return '';
    const audit = state.davidAudit;
    if (!audit) return '';
    const isDavidBusy = state.aiBusy?.kind === 'david';
    const healthTone = audit.healthScore >= 75 ? 'good' : audit.healthScore >= 50 ? 'warn' : 'bad';
    const pivot = audit.recommendedPivot || {};

    return `<div class="modal-backdrop" data-backdrop>
      <section class="modal wide" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal-head">
          <div style="display:flex;align-items:center;gap:10px">
            <span class="agent-avatar green">DP</span>
            <div>
              <div class="modal-title" id="modalTitle">Executive Performance Audit · David Park</div>
              <div class="modal-subtitle">Scope: ${esc(audit.brandFilter)} · Generated ${esc(formatTimestamp(audit.generatedAt))}</div>
            </div>
          </div>
          <button class="modal-close" data-close aria-label="Close" ${state.aiBusy ? 'disabled' : ''}>${icon('close')}</button>
        </div>
        <div class="modal-body">
          ${state.modalError ? `<div class="auth-error" style="margin-bottom:10px">${esc(state.modalError)}</div>` : ''}
          <div class="audit-hero">
            <div class="health-ring ${healthTone}">
              <span class="health-score-num">${audit.healthScore}</span>
              <span class="health-score-label">HEALTH</span>
            </div>
            <div style="flex:1;min-width:220px">
              <div class="eyebrow" style="margin-bottom:4px">EXECUTIVE VERDICT</div>
              <div style="font-size:11.5px;color:#172135;line-height:1.6;font-weight:520">${esc(audit.executiveVerdict)}</div>
              <div class="filter-row" style="margin-top:8px">
                <span class="meta-tag">Open: <strong>${esc(fullCurrency(audit.snapshot?.totalOpenPipelineUsd))}</strong></span>
                <span class="meta-tag">Won: <strong>${esc(fullCurrency(audit.snapshot?.totalWonUsd))}</strong></span>
                <span class="meta-tag">Win Rate: <strong>${esc(audit.snapshot?.overallWinRatePct)}%</strong></span>
                <span class="meta-tag">SLA Breaches: <strong>${esc(audit.snapshot?.activeSlaBreachesCount)}</strong></span>
              </div>
            </div>
          </div>

          <div class="detail-grid" style="margin-top:14px">
            <div class="detail-box">
              <div class="detail-label" style="margin-bottom:8px">Red Flags (${audit.redFlags.length})</div>
              <div class="audit-stack">
                ${
                  audit.redFlags
                    .map(
                      (rf) => `<div class="audit-flag-item ${rf.severity === 'high' ? 'high' : 'medium'}">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px">
                          <strong style="font-size:10px;color:#172135">${esc(rf.area)}</strong>
                          <span class="sev-badge ${rf.severity === 'high' ? 'high' : 'medium'}">${esc(rf.severity.toUpperCase())}</span>
                        </div>
                        <div style="font-size:9.5px;color:#4a576f;line-height:1.5">${esc(rf.detail)}</div>
                      </div>`
                    )
                    .join('') || '<div class="small-note">No critical red flags reported.</div>'
                }
              </div>
            </div>
            <div class="detail-box">
              <div class="detail-label" style="margin-bottom:8px">Kill Recommendations</div>
              <ul class="battlecard-list" style="margin-top:0">
                ${
                  audit.killRecommendations
                    .map((k) => `<li style="margin-bottom:6px">${esc(k)}</li>`)
                    .join('') || '<li>No immediate cuts flagged.</li>'
                }
              </ul>
              <div class="detail-label" style="margin:12px 0 6px">Rep Coaching Notes</div>
              <div class="audit-stack">
                ${
                  audit.repCoachingNotes
                    .map(
                      (rc) => `<div class="audit-coach-item">
                        <div style="font-size:10px;font-weight:700;color:#172135">${esc(rc.rep)}</div>
                        <div style="font-size:9.5px;color:#b94b51;margin-top:2px">Gap: ${esc(rc.issue)}</div>
                        <div style="font-size:9.5px;color:#2e3c53;margin-top:2px">48h Action: ${esc(rc.action)}</div>
                      </div>`
                    )
                    .join('') || '<div class="small-note">All reps operating within target thresholds.</div>'
                }
              </div>
            </div>
          </div>

          <div class="audit-pivot-card" style="margin-top:14px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">
              <div class="eyebrow" style="color:#078c88">RECOMMENDED STRATEGIC PIVOT · READY FOR APPROVAL QUEUE</div>
              <span class="brand-label ${pivot.brand === 'Vescio Sports' ? 'sports' : ''}">${esc(pivot.brand)}</span>
            </div>
            <div style="font-size:13px;font-weight:700;color:#172135">${esc(pivot.title)}</div>
            <div style="font-size:10px;color:#3d4a60;line-height:1.55;margin-top:4px">${esc(pivot.summary)}</div>
            <div class="detail-grid" style="margin-top:10px">
              <div>
                <div class="detail-label">Objective</div>
                <div class="detail-value">${esc(pivot.objective)}</div>
              </div>
              <div>
                <div class="detail-label">Quantitative Rationale</div>
                <div class="detail-value">${esc(pivot.rationale)}</div>
              </div>
            </div>
            ${
              pivot.deliverables?.length
                ? `<div style="margin-top:9px">
                    <div class="detail-label">Proposed Deliverables</div>
                    <ul class="battlecard-list">${pivot.deliverables.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
                  </div>`
                : ''
            }
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-quiet" data-close ${state.aiBusy ? 'disabled' : ''}>Close</button>
          <button type="button" class="btn" data-run-david-audit ${state.aiBusy ? 'disabled' : ''}>
            ${isDavidBusy ? '<span class="ai-spinner dark"></span> Re-running…' : `${icon('chart', 12)} Re-run Audit`}
          </button>
          <button type="button" class="btn btn-primary" data-action="send-david-pivot" ${state.davidPivotSent || state.aiBusy ? 'disabled' : ''}>
            ${state.davidPivotSent ? `${icon('check', 12)} Sent to Approval Queue` : `${icon('send', 12)} Send Pivot to Approval Queue`}
          </button>
        </div>
      </section>
    </div>`;
  }

  return '';
}

function render() {
  const auth = getAuthState();
  const fb = getFirebaseState();

  if (!auth.ready) {
    app.innerHTML = `<div class="boot-screen"><span class="boot-mark">V</span><span>Opening Growth OS…</span></div>`;
    return;
  }

  if (!auth.user) {
    document.title = 'Sign in · Vescio Growth OS';
    app.innerHTML = `${renderSignInGate({ esc, icon, firebaseState: fb })}${
      state.modal === 'firebase-config' ? modalContent() : ''
    }${state.toast ? `<div class="toast" role="status">${icon('check', 13)} ${esc(state.toast)}</div>` : ''}`;
    return;
  }

  const user = auth.user;
  const safeView = enforceRouteAccess(state.view, { silent: true });
  state.view = safeView;
  document.title = `${routeInfo[state.view] || 'Workspace'} · Vescio Growth OS`;

  let body;
  if (state.view === '/') body = dashboard();
  else if (state.view === '/approvals') body = approvalsPage();
  else if (state.view === '/team') body = teamPage();
  else if (state.view === '/campaigns') body = campaignPage();
  else if (state.view === '/crm') body = crmPage();
  else body = fieldPage(user);

  app.innerHTML = `<div class="app-shell">${sidebar(user)}<main class="main-area">${topbar(user)}<div class="content-wrap">${body}</div></main></div>${mobileNav(user)}${modalContent()}${
    state.toast ? `<div class="toast" role="status">${icon('check', 13)} ${esc(state.toast)}</div>` : ''
  }`;
}

async function handleApprovalDecision(id, status, editNotes) {
  const { user } = getAuthState();
  if (!canPerformCeoAction(user)) {
    notify('Only the CEO can approve or reject proposals.');
    return;
  }
  try {
    const existing = getStoreState().approvals.find((a) => a.id === id);
    await decideApproval(id, status, { editNotes, actor: user.name });
    state.modal = null;
    if (status === 'APPROVED' && existing?.type === 'Weekly sprint') {
      notify(`Sprint ${id} approved and launched into Campaign Studio.`);
    } else if (status === 'APPROVED' && existing?.type === 'Social campaign' && existing?.calendarSlots?.length) {
      notify(`Calendar ${id} approved and published to ${existing.brand} Content Calendar.`);
    } else {
      notify(status === 'APPROVED' ? `Proposal ${id} approved and logged.` : `Proposal ${id} rejected and logged.`);
    }
  } catch (err) {
    notify(err instanceof Error ? err.message : 'Unable to update proposal.');
  }
}

async function triggerNadiaProposal(leadId) {
  if (state.aiBusy) return;
  const { user } = getAuthState();
  state.aiBusy = { kind: 'nadia', targetId: leadId, label: 'Nadia Mansour is building the client proposal...' };
  state.modalError = '';
  render();

  try {
    const saved = await runNadiaProposalBuilder({ leadId, actor: user?.name || 'Georges Khoury' });
    state.aiBusy = null;
    state.selectedProposal = saved;
    state.modal = 'proposal-pdf';
    notify(`Nadia Mansour generated ${saved.id} for ${saved.company}.`);
  } catch (err) {
    state.aiBusy = null;
    const msg = err instanceof Error ? err.message : 'Failed to generate proposal.';
    if (state.modal === 'lead') state.modalError = msg;
    notify(msg);
  }
}

async function triggerZiadOutreach(leadId) {
  if (state.aiBusy) return;
  const { user } = getAuthState();
  state.aiBusy = { kind: 'ziad', targetId: leadId, label: 'Ziad is drafting personalized outreach...' };
  state.modalError = '';
  render();

  try {
    const draft = await runZiadOutreachDraft({
      leadId,
      languageMode: state.ziadLang,
      actor: user?.name || 'Georges Khoury'
    });
    state.aiBusy = null;
    state.ziadMessageEdits[leadId] = draft.whatsappMessage;
    state.fieldFocusLeadId = leadId;
    notify(`Ziad drafted ${draft.languageMode} WhatsApp & email outreach.`);
  } catch (err) {
    state.aiBusy = null;
    const msg = err instanceof Error ? err.message : 'Ziad could not generate outreach.';
    if (state.modal === 'lead') state.modalError = msg;
    notify(msg);
  }
}

async function triggerNadiaBattlecard(leadId) {
  if (state.aiBusy) return;
  const { user } = getAuthState();
  state.aiBusy = { kind: 'battlecard', targetId: leadId, label: 'Nadia Mansour is building the battlecard...' };
  state.modalError = '';
  render();

  try {
    await runNadiaBattlecard({ leadId, actor: user?.name || 'Georges Khoury' });
    state.aiBusy = null;
    state.fieldFocusLeadId = leadId;
    notify('Nadia Mansour cached the pre-meeting battlecard.');
  } catch (err) {
    state.aiBusy = null;
    const msg = err instanceof Error ? err.message : 'Could not generate battlecard.';
    if (state.modal === 'lead') state.modalError = msg;
    notify(msg);
  }
}

async function triggerMayaScoring() {
  if (state.aiBusy) return;
  const existingLeads = getStoreState().leads;
  const reparsed = parseRawLeadImport(state.mayaImport.rawText, existingLeads);
  state.mayaImport.parsed = reparsed.leads;
  state.mayaImport.truncated = reparsed.truncated;
  state.mayaImport.totalDetected = reparsed.totalDetected;

  if (!reparsed.leads.length) {
    state.modalError = 'No valid prospect rows detected. Upload a CSV/JSON file or paste leads first.';
    render();
    return;
  }

  state.aiBusy = { kind: 'maya', label: 'Maya Lin is scoring leads...' };
  state.mayaImport.progressText = `Scoring batch 1 of ${Math.ceil(reparsed.leads.length / 15)} with Maya Lin…`;
  state.modalError = '';
  render();

  try {
    const scored = await runMayaLeadScorer({
      parsedLeads: reparsed.leads,
      onProgress: ({ batchIndex, totalBatches, totalCount }) => {
        state.mayaImport.progressText = `Maya Lin is scoring batch ${batchIndex} of ${totalBatches} (${totalCount} prospects)…`;
        render();
      }
    });

    const selectedMap = {};
    scored.forEach((row) => {
      if (!row.isDuplicate && (row.tier === 'A' || row.tier === 'B')) {
        selectedMap[row.index] = true;
      }
    });

    state.mayaImport.scored = scored;
    state.mayaImport.selectedMap = selectedMap;
    state.mayaImport.progressText = '';
    state.aiBusy = null;
    const preCount = Object.keys(selectedMap).length;
    notify(`Maya Lin scored ${scored.length} leads (${preCount} Tier A/B pre-selected).`);
  } catch (err) {
    state.aiBusy = null;
    state.mayaImport.progressText = '';
    const msg = err instanceof Error ? err.message : 'Maya Lin could not score this batch.';
    state.modalError = msg;
    notify(msg);
  }
}

async function triggerDavidAudit() {
  if (state.aiBusy) return;
  const { user } = getAuthState();
  if (!canPerformCeoAction(user)) {
    notify('Only the CEO can run David Park performance audits.');
    return;
  }

  state.aiBusy = { kind: 'david', label: 'David Park is auditing live performance metrics...' };
  state.modalError = '';
  render();

  try {
    const audit = await runDavidPerformanceAudit({ brandFilter: state.brand });
    state.aiBusy = null;
    state.davidAudit = audit;
    state.davidPivotSent = false;
    state.modal = 'david-audit';
    notify(`David Park completed live audit (Health Score: ${audit.healthScore}/100).`);
  } catch (err) {
    state.aiBusy = null;
    const msg = err instanceof Error ? err.message : 'David Park could not complete the audit.';
    if (state.modal === 'david-audit') state.modalError = msg;
    notify(msg);
  }
}

async function exportProposalPdf() {
  const el = document.getElementById('proposalPrintDoc');
  const p = state.selectedProposal;
  if (!el || !p || state.aiBusy) return;

  state.aiBusy = { kind: 'pdf', label: 'Exporting PDF...' };
  render();

  const slug = String(p.company || 'Client')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const filename = `Vescio-Proposal-${slug || 'Client'}-${p.id}.pdf`;

  try {
    const html2pdf = await loadHtml2Pdf();
    const target = document.getElementById('proposalPrintDoc');
    if (!target) throw new Error('Proposal document not mounted.');
    await html2pdf()
      .set({
        margin: [8, 8, 8, 8],
        filename,
        image: { type: 'jpeg', quality: 0.96 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      })
      .from(target)
      .save();
    state.aiBusy = null;
    notify(`Downloaded ${filename}`);
  } catch {
    state.aiBusy = null;
    render();
    window.print();
  }
}

// Native HTML5 Kanban Drag-and-Drop handlers
app.addEventListener('dragstart', (e) => {
  const card = e.target.closest('[data-drag-lead]');
  if (!card || card.getAttribute('draggable') !== 'true') return;
  const leadId = card.dataset.dragLead;
  state.dragLeadId = leadId;
  card.classList.add('dragging');
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', leadId);
  }
});

app.addEventListener('dragover', (e) => {
  const col = e.target.closest('[data-drop-stage]');
  if (!col || !state.dragLeadId) return;
  e.preventDefault();
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  col.classList.add('drag-over');
});

app.addEventListener('dragleave', (e) => {
  const col = e.target.closest('[data-drop-stage]');
  if (!col) return;
  if (!col.contains(e.relatedTarget)) {
    col.classList.remove('drag-over');
  }
});

app.addEventListener('drop', async (e) => {
  const col = e.target.closest('[data-drop-stage]');
  if (!col) return;
  e.preventDefault();
  col.classList.remove('drag-over');
  const targetStage = col.dataset.dropStage;
  const leadId = state.dragLeadId || e.dataTransfer?.getData('text/plain');
  state.dragLeadId = null;
  if (!leadId || !targetStage) return;

  const lead = getStoreState().leads.find((l) => l.id === leadId);
  if (!lead || lead.stage === targetStage) return;
  const { user } = getAuthState();
  try {
    await moveLeadStage(leadId, targetStage, { actor: user?.name || 'Georges Khoury', user });
    notify(`Moved ${lead.company} → ${targetStage}.`);
  } catch (err) {
    notify(err instanceof Error ? err.message : 'Unable to move deal.');
  }
});

app.addEventListener('dragend', () => {
  state.dragLeadId = null;
  document.querySelectorAll('.deal-card.dragging').forEach((el) => el.classList.remove('dragging'));
  document.querySelectorAll('.kanban-col.drag-over').forEach((el) => el.classList.remove('drag-over'));
});

app.addEventListener('click', async (e) => {
  const demoBtn = e.target.closest('[data-demo-login]');
  if (demoBtn) {
    const user = signInDemoUser(demoBtn.dataset.demoLogin);
    await ensureStoreForUser(user);
    const target = getDefaultRoute(user);
    state.view = target;
    history.replaceState({}, '', target);
    notify(`Signed in as ${user.name} (${user.role.toUpperCase()})`);
    return;
  }

  const signOutBtn = e.target.closest('[data-action="sign-out"]');
  if (signOutBtn) {
    activeStoreKey = null;
    teardownStore();
    await signOutUser();
    state.modal = null;
    notify('Signed out of workspace.');
    return;
  }

  const genPropBtn = e.target.closest('[data-generate-proposal]');
  if (genPropBtn) {
    await triggerNadiaProposal(genPropBtn.dataset.generateProposal);
    return;
  }

  const draftZiadBtn = e.target.closest('[data-draft-ziad]');
  if (draftZiadBtn) {
    await triggerZiadOutreach(draftZiadBtn.dataset.draftZiad);
    return;
  }

  const ziadLangBtn = e.target.closest('[data-ziad-lang]');
  if (ziadLangBtn) {
    state.ziadLang = ziadLangBtn.dataset.ziadLang === 'Lebanese Arabic' ? 'Lebanese Arabic' : 'English';
    render();
    return;
  }

  const launchWaBtn = e.target.closest('[data-launch-whatsapp]');
  if (launchWaBtn) {
    const leadId = launchWaBtn.dataset.launchWhatsapp;
    const lead = getStoreState().leads.find((x) => x.id === leadId);
    const msg = getEffectiveZiadMessage(lead);
    if (lead) {
      launchWaBtn.setAttribute('href', buildWhatsappUrl(lead.phone, msg));
      const { user } = getAuthState();
      if (canEditLead(user, lead)) {
        logLeadOutreachSent(leadId, {
          channel: 'WhatsApp',
          messagePreview: msg,
          actor: user?.name || 'Georges Khoury',
          user
        }).catch((err) => console.warn('Outreach log error:', err));
        notify(`WhatsApp launched & logged to ${lead.company} timeline.`);
      } else {
        notify(`WhatsApp opened (view-only lead — assigned to ${lead.rep}).`);
      }
    }
    return;
  }

  const copyZiadEmailBtn = e.target.closest('[data-copy-ziad-email]');
  if (copyZiadEmailBtn) {
    const leadId = copyZiadEmailBtn.dataset.copyZiadEmail;
    const lead = getStoreState().leads.find((x) => x.id === leadId);
    const draft = lead?.outreachDraft;
    if (draft) {
      const fullEmail = `Subject: ${draft.emailSubject}\n\n${draft.emailBody}`;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(fullEmail).catch(() => {});
      }
      notify('Ziad email subject & body copied to clipboard.');
    }
    return;
  }

  const genBattlecardBtn = e.target.closest('[data-generate-battlecard]');
  if (genBattlecardBtn) {
    await triggerNadiaBattlecard(genBattlecardBtn.dataset.generateBattlecard);
    return;
  }

  const nudgeBtn = e.target.closest('[data-nudge-lead]');
  if (nudgeBtn) {
    const { user } = getAuthState();
    if (!canPerformCeoAction(user)) {
      notify('Only the CEO can send SLA nudges.');
      return;
    }
    try {
      const created = await createRepNudge(nudgeBtn.dataset.nudgeLead, {
        actor: user.name,
        hoursOverdue: Number(nudgeBtn.dataset.hoursOverdue || 1)
      });
      notify(`Nudged ${created.rep} on ${created.company} SLA breach.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not send nudge.');
    }
    return;
  }

  const dismissNudgeBtn = e.target.closest('[data-dismiss-nudge]');
  if (dismissNudgeBtn) {
    const { user } = getAuthState();
    await dismissRepNudge(dismissNudgeBtn.dataset.dismissNudge, { actor: user?.name || 'Field Rep' });
    notify('Reminder acknowledged.');
    return;
  }

  const focusFieldLeadBtn = e.target.closest('[data-focus-field-lead]');
  if (focusFieldLeadBtn) {
    state.fieldFocusLeadId = focusFieldLeadBtn.dataset.focusFieldLead;
    state.noteLeadId = focusFieldLeadBtn.dataset.focusFieldLead;
    render();
    return;
  }

  const claimLeadBtn = e.target.closest('[data-claim-lead]');
  if (claimLeadBtn) {
    const { user } = getAuthState();
    try {
      await updateLeadDetails(
        claimLeadBtn.dataset.claimLead,
        { claimLead: true },
        { actor: user?.name || 'Field Rep', user }
      );
      notify(`Lead claimed and assigned to ${user?.name || 'you'}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to claim lead.');
    }
    return;
  }

  const discardPostCallBtn = e.target.closest('[data-action="discard-postcall"]');
  if (discardPostCallBtn) {
    state.postCallPreview = null;
    render();
    return;
  }

  const confirmPostCallBtn = e.target.closest('[data-action="confirm-postcall"]');
  if (confirmPostCallBtn && state.postCallPreview) {
    const { user } = getAuthState();
    const p = state.postCallPreview;
    try {
      const updated = await applyPostCallUpdate(p.leadId, p, {
        rawNote: p.rawNote,
        actor: user?.name || 'Omar Farah',
        user
      });
      state.postCallPreview = null;
      state.note = '';
      state.fieldFocusLeadId = updated.id;
      state.postCallApplied = {
        leadId: updated.id,
        company: updated.company,
        suggestedNextAction: p.suggestedNextAction
      };
      notify(`CRM updated for ${updated.company} (${updated.stage}).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to apply post-call update.');
    }
    return;
  }

  const openSavedProp = e.target.closest('[data-open-saved-proposal]');
  if (openSavedProp) {
    const leadId = openSavedProp.dataset.leadId;
    const propId = openSavedProp.dataset.openSavedProposal;
    const lead = getStoreState().leads.find((x) => x.id === leadId);
    const prop = lead?.proposals?.find((pr) => pr.id === propId);
    if (prop) {
      state.selectedProposal = prop;
      state.modal = 'proposal-pdf';
      render();
    }
    return;
  }

  const downloadPdfBtn = e.target.closest('[data-action="download-proposal-pdf"]');
  if (downloadPdfBtn) {
    await exportProposalPdf();
    return;
  }

  const calSlotBtn = e.target.closest('[data-open-cal-slot]');
  if (calSlotBtn) {
    const activeBrandTab = state.brandCampaignTab === 'Vescio Sports' ? 'Vescio Sports' : 'Vescio AI';
    const slots = getStoreState().campaigns?.calendars?.[activeBrandTab] || [];
    const found = slots.find((s) => s.id === calSlotBtn.dataset.openCalSlot);
    if (found) {
      state.selectedCalendarSlot = found;
      state.modal = 'calendar-slot';
      render();
    }
    return;
  }

  const copyCalBtn = e.target.closest('[data-action="copy-cal-slot"]');
  if (copyCalBtn && state.selectedCalendarSlot) {
    const s = state.selectedCalendarSlot;
    const text = `${s.hook}\n\n${s.copy}\n\n${s.cta}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    notify('Content copy & CTA copied to clipboard.');
    return;
  }

  const sprintTaskBtn = e.target.closest('[data-toggle-sprint-task]');
  if (sprintTaskBtn) {
    const { user } = getAuthState();
    if (!canPerformCeoAction(user)) {
      notify('Only the CEO can update sprint tasks.');
      return;
    }
    const idx = Number(sprintTaskBtn.dataset.toggleSprintTask);
    if (Number.isInteger(idx)) {
      await toggleSprintTask(idx, { actor: user.name });
    }
    return;
  }

  const route = e.target.closest('[data-route]');
  if (route) {
    goto(route.dataset.route);
    return;
  }

  const brand = e.target.closest('[data-brand]');
  if (brand) {
    state.brand = brand.dataset.brand;
    render();
    return;
  }

  const mode = e.target.closest('[data-crm-mode]');
  if (mode) {
    state.crmMode = mode.dataset.crmMode;
    render();
    return;
  }

  const cbrand = e.target.closest('[data-campaign-brand]');
  if (cbrand) {
    state.brandCampaignTab = cbrand.dataset.campaignBrand;
    render();
    return;
  }

  const lead = e.target.closest('[data-lead]');
  if (lead && !e.target.closest('[data-action="copy-whatsapp"]') && !e.target.closest('select')) {
    state.selectedLead = lead.dataset.lead;
    state.modal = 'lead';
    state.modalError = '';
    render();
    return;
  }

  const copyBtn = e.target.closest('[data-action="copy-whatsapp"]');
  if (copyBtn) {
    const l = getStoreState().leads.find((x) => x.id === copyBtn.dataset.lead);
    const text = getEffectiveZiadMessage(l);
    if (text && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    notify('WhatsApp message copied to clipboard.');
    return;
  }

  const editAgentBtn = e.target.closest('[data-edit-agent]');
  if (editAgentBtn) {
    if (!canPerformCeoAction(getAuthState().user)) {
      notify('Only the CEO can edit AI identities.');
      return;
    }
    state.selectedAgentId = editAgentBtn.dataset.editAgent;
    state.modal = 'edit-agent';
    render();
    return;
  }

  const editBrandBtn = e.target.closest('[data-edit-brand]');
  if (editBrandBtn) {
    if (!canPerformCeoAction(getAuthState().user)) {
      notify('Only the CEO can edit Brand Brains.');
      return;
    }
    state.selectedBrandId = editBrandBtn.dataset.editBrand;
    state.modal = 'edit-brand';
    render();
    return;
  }

  const action = e.target.closest('[data-approval-action]');
  if (action) {
    const { user } = getAuthState();
    if (!canPerformCeoAction(user)) {
      notify('Only the CEO can review or decide proposals.');
      return;
    }
    const id = action.dataset.id;
    const act = action.dataset.approvalAction;
    if (act === 'approve') {
      await handleApprovalDecision(id, 'APPROVED');
    } else if (act === 'reject') {
      await handleApprovalDecision(id, 'REJECTED');
    } else {
      state.selectedApproval = id;
      state.modal = act === 'edit' ? 'edit-approval' : 'proposal';
      render();
    }
    return;
  }

  const saveApproveBtn = e.target.closest('[data-action="save-and-approve"]');
  if (saveApproveBtn) {
    const id = saveApproveBtn.dataset.id;
    const { user } = getAuthState();
    if (!canPerformCeoAction(user)) return;
    try {
      const updates = {
        title: document.getElementById('editApprovalTitle')?.value,
        budget: document.getElementById('editApprovalBudget')?.value,
        objective: document.getElementById('editApprovalObjective')?.value,
        summary: document.getElementById('editApprovalSummary')?.value,
        rationale: document.getElementById('editApprovalRationale')?.value,
        editNotes: document.getElementById('editApprovalNotes')?.value
      };
      await updateApproval(id, updates, { actor: user.name });
      await handleApprovalDecision(id, 'APPROVED', updates.editNotes);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save and approve proposal.');
    }
    return;
  }

  const disconnectFb = e.target.closest('[data-action="disconnect-firebase"]');
  if (disconnectFb) {
    if (!canPerformCeoAction(getAuthState().user)) {
      notify('Only the CEO can manage Firebase connections.');
      return;
    }
    activeStoreKey = null;
    teardownStore();
    await clearFirebaseConfig();
    await initAuth();
    const { user } = getAuthState();
    await ensureStoreForUser(user, { force: true });
    state.modal = null;
    state.modalError = '';
    notify('Disconnected from Firebase. Switched to Local Persistence Mode.');
    return;
  }

  const resetLocal = e.target.closest('[data-action="reset-local-store"]');
  if (resetLocal) {
    if (!canPerformCeoAction(getAuthState().user)) {
      notify('Only the CEO can reset workspace data.');
      return;
    }
    resetLocalDemoStore();
    state.modal = null;
    notify('Local persistence store reset to default seed data.');
    return;
  }

  const close = e.target.closest('[data-close]');
  if (close) {
    if (state.aiBusy) return;
    state.modal = null;
    state.modalError = '';
    render();
    return;
  }

  if (e.target.matches('[data-backdrop]')) {
    if (state.aiBusy) return;
    state.modal = null;
    state.modalError = '';
    render();
    return;
  }

  const runDavidBtn = e.target.closest('[data-run-david-audit]');
  if (runDavidBtn) {
    await triggerDavidAudit();
    return;
  }

  const sendDavidPivotBtn = e.target.closest('[data-action="send-david-pivot"]');
  if (sendDavidPivotBtn && state.davidAudit?.recommendedPivot) {
    const { user } = getAuthState();
    if (!canPerformCeoAction(user)) {
      notify('Only the CEO can submit performance pivots.');
      return;
    }
    try {
      const saved = await submitDavidPivotToApprovals(state.davidAudit.recommendedPivot, { actor: user.name });
      state.davidPivotSent = true;
      notify(`David Park's pivot "${saved.title}" (${saved.id}) added to Approval Queue.`);
    } catch (err) {
      state.modalError = err instanceof Error ? err.message : 'Could not submit pivot to Approval Queue.';
      notify(state.modalError);
    }
    return;
  }

  const runMayaBtn = e.target.closest('[data-action="run-maya-score"]');
  if (runMayaBtn) {
    await triggerMayaScoring();
    return;
  }

  const mayaPresetBtn = e.target.closest('[data-action="maya-select-preset"]');
  if (mayaPresetBtn && Array.isArray(state.mayaImport.scored)) {
    const preset = mayaPresetBtn.dataset.preset;
    const nextMap = {};
    if (preset === 'ab') {
      state.mayaImport.scored.forEach((row) => {
        if (!row.isDuplicate && (row.tier === 'A' || row.tier === 'B')) nextMap[row.index] = true;
      });
    } else if (preset === 'all-new') {
      state.mayaImport.scored.forEach((row) => {
        if (!row.isDuplicate) nextMap[row.index] = true;
      });
    }
    state.mayaImport.selectedMap = nextMap;
    render();
    return;
  }

  const mayaResetBtn = e.target.closest('[data-action="maya-reset-scored"]');
  if (mayaResetBtn) {
    state.mayaImport.scored = null;
    state.mayaImport.selectedMap = {};
    state.modalError = '';
    render();
    return;
  }

  const mayaClearBtn = e.target.closest('[data-action="maya-clear-input"]');
  if (mayaClearBtn) {
    state.mayaImport = {
      ...state.mayaImport,
      rawText: '',
      fileName: '',
      parsed: [],
      truncated: false,
      totalDetected: 0,
      scored: null,
      selectedMap: {}
    };
    state.modalError = '';
    render();
    return;
  }

  const pushMayaBtn = e.target.closest('[data-action="push-maya-leads"]');
  if (pushMayaBtn && Array.isArray(state.mayaImport.scored)) {
    const { user } = getAuthState();
    const chosen = state.mayaImport.scored.filter((row) => Boolean(state.mayaImport.selectedMap[row.index]));
    if (!chosen.length) {
      notify('Select at least one lead to push to CRM.');
      return;
    }
    try {
      const created = await bulkImportLeads(chosen, {
        repOwnerCode: state.mayaImport.repOwnerCode || 'UN',
        actor: user?.name || 'Georges Khoury',
        user
      });
      state.mayaImport = {
        rawText: '',
        fileName: '',
        parsed: [],
        truncated: false,
        totalDetected: 0,
        scored: null,
        selectedMap: {},
        repOwnerCode: user?.role === 'salesman' ? user.repCode || 'UN' : 'UN',
        progressText: ''
      };
      state.modal = null;
      state.modalError = '';
      notify(`Maya Lin pushed ${created.length} scored lead${created.length === 1 ? '' : 's'} into CRM.`);
    } catch (err) {
      state.modalError = err instanceof Error ? err.message : 'Unable to push leads to CRM.';
      notify(state.modalError);
    }
    return;
  }

  const modalBtn = e.target.closest('[data-modal]');
  if (modalBtn) {
    const requested = modalBtn.dataset.modal;
    const { user } = getAuthState();
    if (user && !canPerformCeoAction(user) && ['new-brief', 'generate-calendar', 'firebase-config', 'david-audit'].includes(requested)) {
      notify('CEO access required for this action.');
      return;
    }
    if (requested === 'generate-calendar') {
      state.calendarDraft = { ...state.calendarDraft, brand: state.brandCampaignTab };
    } else if (requested === 'new-brief' && state.brand !== 'All Brands') {
      state.briefDraft = { ...state.briefDraft, brand: state.brand };
    } else if (requested === 'maya-import') {
      if (user?.role === 'salesman' && state.mayaImport.repOwnerCode !== 'UN' && state.mayaImport.repOwnerCode !== user.repCode) {
        state.mayaImport.repOwnerCode = user.repCode || 'UN';
      }
      if (state.mayaImport.rawText) {
        const res = parseRawLeadImport(state.mayaImport.rawText, getStoreState().leads);
        state.mayaImport.parsed = res.leads;
        state.mayaImport.truncated = res.truncated;
        state.mayaImport.totalDetected = res.totalDetected;
      }
    }
    state.modal = requested;
    state.modalError = '';
    render();
    return;
  }

  const toastBtn = e.target.closest('[data-toast]');
  if (toastBtn) {
    notify(toastBtn.dataset.toast);
  }
});

app.addEventListener('change', async (e) => {
  if (e.target.matches('[data-stage-lead]')) {
    const leadId = e.target.dataset.stageLead;
    const newStage = e.target.value;
    const { user } = getAuthState();
    try {
      const updated = await moveLeadStage(leadId, newStage, { actor: user?.name || 'Georges Khoury', user });
      notify(`${updated.company} moved to ${newStage}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to move stage.');
      render();
    }
    return;
  }
  if (e.target.id === 'fieldFocusLead') {
    state.fieldFocusLeadId = e.target.value;
    render();
    return;
  }
  if (e.target.id === 'brandFilter') {
    state.brand = e.target.value;
    render();
    return;
  }
  if (e.target.id === 'approvalStatusFilter') {
    state.approvalStatusFilter = e.target.value;
    render();
    return;
  }
  if (e.target.id === 'approvalFilter') {
    state.approvalBrandFilter = e.target.value;
    render();
    return;
  }
  if (e.target.id === 'approvalType') {
    state.approvalTypeFilter = e.target.value;
    render();
    return;
  }
  if (e.target.id === 'callNoteLead') {
    state.noteLeadId = e.target.value;
    state.postCallPreview = null;
    return;
  }
  if (e.target.id === 'mayaFileInput') {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = parseRawLeadImport(text, getStoreState().leads);
      state.mayaImport = {
        ...state.mayaImport,
        rawText: text,
        fileName: file.name,
        parsed: res.leads,
        truncated: res.truncated,
        totalDetected: res.totalDetected,
        scored: null,
        selectedMap: {}
      };
      state.modalError = '';
      render();
    };
    reader.onerror = () => {
      state.modalError = 'Unable to read the selected file.';
      render();
    };
    reader.readAsText(file);
    return;
  }
  if (e.target.matches('[data-maya-check]')) {
    const idx = Number(e.target.dataset.mayaCheck);
    if (Number.isInteger(idx)) {
      if (e.target.checked) state.mayaImport.selectedMap[idx] = true;
      else delete state.mayaImport.selectedMap[idx];
      render();
    }
    return;
  }
  if (e.target.id === 'mayaRepAssign') {
    state.mayaImport.repOwnerCode = e.target.value;
    return;
  }
  if (e.target.id === 'toggleLbpPricing') {
    state.showLbpPricing = Boolean(e.target.checked);
    render();
  }
});

app.addEventListener('input', (e) => {
  if (e.target.id === 'authEmail' || e.target.id === 'authPassword') {
    clearAuthError();
    document.querySelector('.auth-error')?.remove();
    return;
  }
  if (e.target.id === 'mayaRawInput') {
    const text = e.target.value;
    const res = parseRawLeadImport(text, getStoreState().leads);
    state.mayaImport.rawText = text;
    state.mayaImport.parsed = res.leads;
    state.mayaImport.truncated = res.truncated;
    state.mayaImport.totalDetected = res.totalDetected;
    const dupCount = res.leads.filter((l) => l.isDuplicate).length;
    const freshCount = res.leads.length - dupCount;
    const summaryEl = document.getElementById('mayaParseSummary');
    if (summaryEl) {
      summaryEl.innerHTML = res.leads.length
        ? `<span class="stage-pill blue">${res.leads.length} lead${res.leads.length === 1 ? '' : 's'} ready</span>
           <span class="stage-pill green">${freshCount} new</span>
           ${dupCount ? `<span class="sla-badge">${dupCount} duplicate${dupCount === 1 ? '' : 's'} flagged</span>` : '<span class="meta-tag">0 CRM duplicates</span>'}
           ${res.truncated ? `<span class="meta-tag">Showing first 60 of ${res.totalDetected}</span>` : ''}`
        : '<span class="small-note">Upload a file or paste rows above to preview parsed prospects and run CRM deduplication.</span>';
    }
    const scoreBtn = document.getElementById('mayaScoreBtn');
    if (scoreBtn) {
      scoreBtn.disabled = !res.leads.length || Boolean(state.aiBusy);
      scoreBtn.innerHTML = `${icon('sparkle', 13)} Score with Maya Lin (${res.leads.length})`;
    }
    return;
  }
  if (e.target.matches('[data-ziad-msg]')) {
    const leadId = e.target.dataset.ziadMsg;
    state.ziadMessageEdits[leadId] = e.target.value;
    const lead = getStoreState().leads.find((x) => x.id === leadId);
    if (lead) {
      const nextUrl = buildWhatsappUrl(lead.phone, e.target.value);
      document.querySelectorAll('[data-launch-whatsapp]').forEach((el) => {
        if (el.dataset.launchWhatsapp === leadId) {
          el.setAttribute('href', nextUrl);
        }
      });
    }
    return;
  }
  if (e.target.id === 'callNote') {
    state.note = e.target.value;
    return;
  }
  if (e.target.id === 'leadSearch') {
    const start = e.target.selectionStart;
    state.search = e.target.value;
    const content = document.querySelector('.crm-board') || document.querySelector('.table-wrap');
    const rows = filteredLeadsForCrm();
    const { user } = getAuthState();
    if (content) {
      const fresh = document.createElement('div');
      fresh.innerHTML = state.crmMode === 'kanban' ? kanbanBoard(rows, user) : leadTable(rows, user);
      content.replaceWith(fresh.firstElementChild);
    }
    const count = document.querySelector('.section-row .section-title');
    if (count) {
      count.innerHTML = `${state.crmMode === 'kanban' ? 'Opportunity stages' : 'All opportunities'} <span style="font-weight:500;color:#929bab">· ${rows.length} records</span>`;
    }
    const input = document.getElementById('leadSearch');
    input?.focus();
    input?.setSelectionRange(start, start);
  }
});

app.addEventListener('submit', async (e) => {
  if (e.target.id === 'firebaseSignInForm') {
    e.preventDefault();
    const email = document.getElementById('authEmail')?.value || '';
    const password = document.getElementById('authPassword')?.value || '';
    const profile = await signInWithEmailPassword(email, password);
    if (profile) {
      await ensureStoreForUser(profile);
      const target = getDefaultRoute(profile);
      state.view = target;
      history.replaceState({}, '', target);
      notify(`Welcome back, ${profile.name}.`);
    }
    return;
  }

  if (e.target.id === 'firebaseConfigForm') {
    e.preventDefault();
    const raw = document.getElementById('firebaseConfigJson')?.value || '';
    try {
      activeStoreKey = null;
      await saveFirebaseConfig(raw);
      await initAuth();
      const { user } = getAuthState();
      await ensureStoreForUser(user, { force: true });
      state.modal = null;
      state.modalError = '';
      notify('Connected to Firebase successfully.');
    } catch (err) {
      state.modalError = err instanceof Error ? err.message : 'Invalid Firebase configuration.';
      render();
    }
    return;
  }

  if (e.target.id === 'briefForm') {
    e.preventDefault();
    const { user } = getAuthState();
    if (!canPerformCeoAction(user) || state.aiBusy) return;
    const brandName = document.getElementById('briefBrand')?.value || 'Vescio AI';
    const focusProduct = document.getElementById('briefProduct')?.value || '';
    const goal = (document.getElementById('briefGoal')?.value || '').trim();
    const budget = (document.getElementById('briefBudget')?.value || '').trim();
    const context = (document.getElementById('briefContext')?.value || '').trim();
    if (!goal) return;

    state.briefDraft = { brand: brandName, product: focusProduct, goal, budget, context };
    state.aiBusy = { kind: 'elena', label: 'Elena Vance is drafting the sprint...' };
    state.modalError = '';
    render();

    try {
      const created = await runElenaSprintPlanner({
        brandName,
        goal,
        budget,
        focusProduct,
        context,
        actor: user.name
      });
      state.aiBusy = null;
      state.briefDraft = { brand: '', product: '', goal: '', budget: '', context: '' };
      state.modal = null;
      notify(`Elena Vance submitted "${created.title}" (${created.id}) to the Approval Queue.`);
    } catch (err) {
      state.aiBusy = null;
      const msg = err instanceof Error ? err.message : 'Elena Vance could not generate the sprint.';
      state.modalError = msg;
      notify(msg);
    }
    return;
  }

  if (e.target.id === 'calendarGenForm') {
    e.preventDefault();
    const { user } = getAuthState();
    if (!canPerformCeoAction(user) || state.aiBusy) return;
    const brandName = document.getElementById('calGenBrand')?.value || state.brandCampaignTab;
    const languageMode = document.getElementById('calGenLang')?.value || 'Bilingual EN/AR';
    const theme = (document.getElementById('calGenTheme')?.value || '').trim();

    state.calendarDraft = { brand: brandName, languageMode, theme };
    state.aiBusy = { kind: 'tariq', label: 'Tariq Haddad is crafting the 5-day calendar...' };
    state.modalError = '';
    render();

    try {
      const created = await runTariqContentCalendar({
        brandName,
        theme,
        languageMode,
        actor: user.name
      });
      state.aiBusy = null;
      state.calendarDraft = { brand: '', languageMode: 'Bilingual EN/AR', theme: '' };
      state.modal = null;
      notify(`Tariq Haddad submitted ${created.calendarSlots.length} content slots (${created.id}) to Approvals.`);
    } catch (err) {
      state.aiBusy = null;
      const msg = err instanceof Error ? err.message : 'Tariq Haddad could not generate the calendar.';
      state.modalError = msg;
      notify(msg);
    }
    return;
  }

  if (e.target.id === 'editApprovalForm') {
    e.preventDefault();
    const { user } = getAuthState();
    if (!canPerformCeoAction(user)) return;
    const id = e.target.dataset.id;
    try {
      await updateApproval(
        id,
        {
          title: document.getElementById('editApprovalTitle')?.value,
          budget: document.getElementById('editApprovalBudget')?.value,
          objective: document.getElementById('editApprovalObjective')?.value,
          summary: document.getElementById('editApprovalSummary')?.value,
          rationale: document.getElementById('editApprovalRationale')?.value,
          editNotes: document.getElementById('editApprovalNotes')?.value
        },
        { actor: user.name }
      );
      state.modal = null;
      notify(`Saved edits to proposal ${id}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save proposal edits.');
    }
    return;
  }

  if (e.target.id === 'editAgentForm') {
    e.preventDefault();
    const { user } = getAuthState();
    if (!canPerformCeoAction(user)) return;
    const id = e.target.dataset.id;
    const permsRaw = document.getElementById('agentPermissions')?.value || '';
    const permissions = permsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      await updateAIEmployee(
        id,
        {
          role: document.getElementById('agentRole')?.value,
          mandate: document.getElementById('agentMandate')?.value,
          kpi: document.getElementById('agentKpi')?.value,
          bias: document.getElementById('agentBias')?.value,
          permissions,
          status: document.getElementById('agentStatus')?.value
        },
        { actor: user.name }
      );
      state.modal = null;
      notify('AI employee identity updated and persisted.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save AI identity.');
    }
    return;
  }

  if (e.target.id === 'editBrandForm') {
    e.preventDefault();
    const { user } = getAuthState();
    if (!canPerformCeoAction(user)) return;
    const id = e.target.dataset.id;
    const productsRaw = document.getElementById('brandProducts')?.value || '';
    const products = productsRaw
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const tiersRaw = document.getElementById('brandTiers')?.value || '';
    const pricingTiers = tiersRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      await updateBrandBrain(
        id,
        {
          description: document.getElementById('brandDescription')?.value,
          products,
          icp: document.getElementById('brandIcp')?.value,
          tone: document.getElementById('brandTone')?.value,
          pricingTiers
        },
        { actor: user.name }
      );
      state.modal = null;
      notify('Brand Brain updated and persisted.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update Brand Brain.');
    }
    return;
  }

  if (e.target.id === 'editLeadForm') {
    e.preventDefault();
    const { user } = getAuthState();
    const id = e.target.dataset.id;
    try {
      await updateLeadDetails(
        id,
        {
          value: Number(document.getElementById('editLeadValue')?.value),
          nextFollowUpDate: document.getElementById('editLeadFollowUp')?.value || '',
          repOwnerCode: document.getElementById('editLeadRep')?.value,
          followUpTask: document.getElementById('editLeadTask')?.value || '',
          pain: document.getElementById('editLeadPain')?.value || ''
        },
        { actor: user?.name || 'Georges Khoury', user }
      );
      notify('Deal details and ownership saved.');
    } catch (err) {
      state.modalError = err instanceof Error ? err.message : 'Unable to save deal changes.';
      notify(state.modalError);
    }
    return;
  }

  if (e.target.id === 'callNoteForm') {
    e.preventDefault();
    if (state.aiBusy) return;
    const noteText = (document.getElementById('callNote')?.value || '').trim();
    const leadId = document.getElementById('callNoteLead')?.value || '';
    if (!noteText) {
      notify('Add a quick call note before parsing with AI.');
      return;
    }
    const { user } = getAuthState();
    state.note = noteText;
    state.noteLeadId = leadId;
    state.postCallApplied = null;
    state.aiBusy = { kind: 'postcall', targetId: leadId, label: 'Parsing call note with AI...' };
    render();

    try {
      const parsed = await runPostCallParser({
        leadId,
        rawNote: noteText,
        actor: user?.name || 'Omar Farah'
      });
      state.aiBusy = null;
      state.postCallPreview = parsed;
      notify('AI parsed your call note. Review and click Confirm & Update CRM.');
    } catch (err) {
      state.aiBusy = null;
      notify(err instanceof Error ? err.message : 'Unable to parse call note with AI.');
    }
    return;
  }

  if (e.target.id === 'leadForm') {
    e.preventDefault();
    const { user } = getAuthState();
    const company = (document.getElementById('leadCompany')?.value || '').trim();
    const contact = (document.getElementById('leadContact')?.value || '').trim();
    const brand = document.getElementById('leadBrand')?.value || 'Vescio AI';
    const product = document.getElementById('leadProduct')?.value || 'Vescio Nexus';
    const value = Number(document.getElementById('leadValue')?.value || 25000);
    try {
      await createLead(
        {
          company,
          contact,
          brand,
          product,
          value,
          owner: user?.repCode || 'GK',
          ownerUid: user?.uid || '',
          rep: user?.name || 'Georges Khoury'
        },
        { actor: user?.name || 'Georges Khoury' }
      );
      state.modal = null;
      state.search = '';
      notify(`${company} added to CRM pipeline.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create lead.');
    }
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.modal && !state.aiBusy) {
    state.modal = null;
    state.modalError = '';
    render();
  }
  if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
    const { user } = getAuthState();
    if (user) {
      e.preventDefault();
      goto('/crm');
      document.getElementById('leadSearch')?.focus();
    }
  }
});

let activeStoreKey = null;

async function ensureStoreForUser(user, { force = false } = {}) {
  if (!user) {
    activeStoreKey = null;
    return;
  }
  const fb = getFirebaseState();
  const key = `${fb.mode}:${user.uid}`;
  if (!force && activeStoreKey === key) return;
  activeStoreKey = key;
  await initStore({ user });
}

async function bootstrap() {
  subscribeAuth(async (auth) => {
    if (auth.user) {
      await ensureStoreForUser(auth.user);
      state.view = enforceRouteAccess(state.view, { silent: true });
    } else {
      activeStoreKey = null;
    }
    render();
  });

  subscribeStore(() => {
    render();
  });

  await initFirebase();
  const auth = await initAuth();
  if (auth.user) {
    await ensureStoreForUser(auth.user);
  }
  render();
}

bootstrap();
