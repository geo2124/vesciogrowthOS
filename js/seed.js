export const PIPELINE_STAGES = [
  'New Lead',
  'AI Qualified',
  'Contacted',
  'Demo Scheduled',
  'Proposal Sent',
  'Negotiation',
  'Won',
  'Lost'
];

export const SEED_BRANDS = [
  {
    id: 'vescio-ai',
    name: 'Vescio AI',
    tagline: 'B2B · Enterprise',
    accent: 'ai',
    description:
      'Business software for teams that need operations, finance, and customer data working as one.',
    products: ['Vescio Nexus · ERP', 'Vescio Pulse · POS', 'Veleron · BI'],
    icp: 'Multi-location operators, 50–1,000 employees',
    tone: 'Confident · clear · outcomes-led',
    pricingTiers: ['Growth', 'Scale', 'Enterprise'],
    order: 1
  },
  {
    id: 'vescio-sports',
    name: 'Vescio Sports',
    tagline: 'Sports · Federation tech',
    accent: 'sports',
    description:
      'Connected tools for federations, academies, clubs, and performance teams.',
    products: [
      'Vescio Vector · Academy ERP',
      'Aureon Coach · Video',
      'DOAT · Tournaments'
    ],
    icp: 'Federations, clubs & academies',
    tone: 'Human · progressive · precise',
    pricingTiers: ['Academy', 'Federation', 'Pro Club'],
    order: 2
  }
];

export const SEED_AI_EMPLOYEES = [
  {
    id: 'ai-elena-vance',
    name: 'Elena Vance',
    role: 'Head of Marketing · CMO',
    initials: 'EV',
    tone: '',
    mandate:
      'Convert approved growth goals into measurable weekly sprints and enforce the human follow-up SLA.',
    kpi: 'Qualified pipeline / sprint',
    bias: 'Strategic · KPI-obsessed',
    tasks: '2 active sprints',
    permissions: ['Sprint planning', 'Task delegation', 'SLA audit'],
    humanGate: 'CEO approval for strategy',
    status: 'ACTIVE',
    order: 1
  },
  {
    id: 'ai-tariq-haddad',
    name: 'Tariq Haddad',
    role: 'Brand & Content Director',
    initials: 'TH',
    tone: 'coral',
    mandate:
      'Keep every campaign on-brand and create clear, bilingual content across owned and paid channels.',
    kpi: 'Content-attributed demand',
    bias: 'Creative · Brand-first',
    tasks: '8 content assets',
    permissions: ['Brand voice', 'Content calendar', 'Ad copy'],
    humanGate: 'CEO approval for strategy',
    status: 'ACTIVE',
    order: 2
  },
  {
    id: 'ai-maya-lin',
    name: 'Maya Lin',
    role: 'Growth & Lead-Gen Agent',
    initials: 'ML',
    tone: 'green',
    mandate:
      'Find, enrich, and score target-fit B2B companies before any lead reaches the sales team.',
    kpi: 'Sales-accepted lead rate',
    bias: 'Analytical · Fit-first',
    tasks: '14 leads scored',
    permissions: ['Lead enrichment', 'A/B/C scoring', 'Routing'],
    humanGate: 'CEO approval for strategy',
    status: 'ACTIVE',
    order: 3
  },
  {
    id: 'ai-nadia-mansour',
    name: 'Nadia Mansour',
    role: 'Sales Enablement Architect',
    initials: 'NM',
    tone: 'violet',
    mandate:
      'Equip each rep with relevant proposals, pricing context, and pre-call battlecards.',
    kpi: 'Proposal-to-demo conversion',
    bias: 'Consultative · Value-led',
    tasks: '3 battlecards due',
    permissions: ['Proposal drafts', 'Pricing sheets', 'Battlecards'],
    humanGate: 'CEO approval for strategy',
    status: 'ACTIVE',
    order: 4
  },
  {
    id: 'ai-ziad',
    name: 'Ziad',
    role: 'AI SDR · Concierge',
    initials: 'Z',
    tone: 'ochre',
    mandate:
      'Draft personal, respectful WhatsApp and email follow-ups that keep warm deals moving.',
    kpi: 'Positive reply rate',
    bias: 'Warm · Persistent',
    tasks: '6 follow-ups queued',
    permissions: ['Draft outreach', 'Cadence planning', 'No auto-send'],
    humanGate: 'Required before send',
    status: 'ACTIVE',
    order: 5
  },
  {
    id: 'ai-david-park',
    name: 'David Park',
    role: 'Performance Analyst',
    initials: 'DP',
    tone: '',
    mandate:
      'Separate durable pipeline signals from vanity metrics; call out underperforming spend early.',
    kpi: 'Forecast accuracy',
    bias: 'Blunt · Data-driven',
    tasks: '1 campaign audit',
    permissions: ['Funnel analysis', 'Rep scorecard', 'Budget flags'],
    humanGate: 'CEO approval for strategy',
    status: 'ACTIVE',
    order: 6
  }
];

export const SEED_APPROVALS = [
  {
    id: 'AP-031',
    title: 'Q3 Vescio Nexus demand sprint',
    type: 'Weekly sprint',
    agent: 'Elena Vance',
    initials: 'EV',
    tone: '',
    date: '12 min ago',
    brand: 'Vescio AI',
    summary:
      'A 2-week sprint focused on multi-location distributors in the Gulf, with 3 proof-led LinkedIn assets and 1 executive roundtable invitation sequence.',
    objective:
      'Generate 18 sales-accepted ERP opportunities from accounts with 3+ operating locations.',
    budget: '$8,400',
    channels: ['LinkedIn', 'Email'],
    deliverables: [
      '3 executive POV posts',
      '1 customer proof carousel',
      '65-account invitation sequence'
    ],
    rationale:
      'The last cohort converted 2.3x better when the outreach led with month-end close pain rather than feature lists.',
    status: 'PENDING',
    editNotes: '',
    decidedBy: null,
    decidedAt: null,
    createdAt: '2026-06-30T09:48:00.000Z'
  },
  {
    id: 'AP-030',
    title: 'Academy director success story campaign',
    type: 'Social campaign',
    agent: 'Tariq Haddad',
    initials: 'TH',
    tone: 'coral',
    date: '48 min ago',
    brand: 'Vescio Sports',
    summary:
      'A bilingual EN/AR customer-story concept positioning Vescio Vector as the operating layer for growing academies.',
    objective:
      'Increase qualified federation and academy demo requests by 20% this month.',
    budget: '$3,200',
    channels: ['LinkedIn', 'Instagram'],
    deliverables: [
      '1 bilingual customer story',
      '4 short-form cutdowns',
      '1 academy operations checklist'
    ],
    rationale:
      'Prospects respond more strongly to peer proof and operational outcomes than broad platform claims.',
    status: 'PENDING',
    editNotes: '',
    decidedBy: null,
    decidedAt: null,
    createdAt: '2026-06-30T09:12:00.000Z'
  },
  {
    id: 'AP-029',
    title: 'Re-engage 14 warm POS opportunities',
    type: 'Outreach batch',
    agent: 'Ziad',
    initials: 'Z',
    tone: 'ochre',
    date: '2 hours ago',
    brand: 'Vescio AI',
    summary:
      'A personalized WhatsApp follow-up batch for qualified retail leads that attended a Pulse demo but have not confirmed a pilot.',
    objective:
      'Book 5 branch-level workflow reviews from the current warm cohort.',
    budget: 'No paid spend',
    channels: ['WhatsApp'],
    deliverables: [
      '14 personalized draft messages',
      'Rep review queue',
      '7-day follow-up cadence'
    ],
    rationale:
      'Every draft stays in a rep-owned queue. Nothing is sent automatically.',
    status: 'PENDING',
    editNotes: '',
    decidedBy: null,
    decidedAt: null,
    createdAt: '2026-06-30T08:00:00.000Z'
  },
  {
    id: 'AP-028',
    title: 'Retire low-converting broad sports ad set',
    type: 'Performance change',
    agent: 'David Park',
    initials: 'DP',
    tone: 'green',
    date: 'Yesterday',
    brand: 'Vescio Sports',
    summary:
      'Pause the broad "sports technology" audience and reallocate remaining spend to federation operations and academy ERP intent cohorts.',
    objective:
      'Improve qualified demo cost; current broad set is 41% above target.',
    budget: 'Reallocate remaining $1,600',
    channels: ['Instagram', 'LinkedIn'],
    deliverables: [
      'Pause 1 broad audience',
      'Shift budget to 2 high-fit cohorts',
      'Review in 7 days'
    ],
    rationale:
      'The broad set delivered reach but 0 qualified opportunities after 1,940 visits. Keep the decision reversible and review after one week.',
    status: 'PENDING',
    editNotes: '',
    decidedBy: null,
    decidedAt: null,
    createdAt: '2026-06-29T15:30:00.000Z'
  }
];

const hoursAgoIso = (hours) => new Date(Date.now() - hours * 3600 * 1000).toISOString();
const daysFromNowYmd = (days) => {
  const d = new Date(Date.now() + days * 24 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
};

export const SALES_REPS = [
  {
    uid: 'demo-omar',
    owner: 'OF',
    rep: 'Omar Farah',
    roleLabel: 'Enterprise sales · Vescio AI'
  },
  {
    uid: 'demo-sara',
    owner: 'SK',
    rep: 'Sara Karam',
    roleLabel: 'Sports sales · Vescio Sports'
  },
  {
    uid: 'demo-maya',
    owner: 'MK',
    rep: 'Maya Khoury',
    roleLabel: 'Mid-market sales · Vescio AI'
  },
  {
    uid: 'demo-ceo',
    owner: 'GK',
    rep: 'Georges Khoury',
    roleLabel: 'CEO · Executive sponsor'
  },
  {
    uid: '',
    owner: 'UN',
    rep: 'Unassigned',
    roleLabel: 'Open rep queue'
  }
];

export const SEED_LEADS = [
  {
    id: 'DL-2048',
    company: 'Northstar Systems',
    initials: 'NS',
    contact: 'Rami Darwish',
    title: 'Chief Operating Officer',
    email: 'rami@northstarsys.example',
    phone: '+971 50 555 0147',
    brand: 'Vescio AI',
    product: 'Vescio Nexus',
    score: 94,
    stage: 'Demo Scheduled',
    value: 68000,
    owner: 'OF',
    ownerUid: 'demo-omar',
    rep: 'Omar Farah',
    time: 'Today · 10:30 AM',
    nextFollowUpDate: daysFromNowYmd(0),
    followUpTask: 'Confirm COO + Finance Lead agenda ahead of Nexus demo',
    source: 'Partner referral',
    pain: 'Disconnected finance and inventory reporting across 4 locations.',
    last: 'Discovery call completed; wants implementation plan before Friday.',
    slaRisk: true,
    lastTouchedAt: hoursAgoIso(27),
    battlecard: null,
    outreachDraft: null,
    proposals: [],
    createdAt: '2026-06-29T16:20:00.000Z',
    timeline: [
      [
        'AI qualified',
        'Maya Lin scored this lead 94/100 — ERP replacement intent confirmed.',
        'Yesterday · 4:20 PM'
      ],
      [
        'Discovery call',
        'Omar Farah confirmed COO and evaluation timeline.',
        'Today · 9:15 AM'
      ],
      [
        'Demo booked',
        'Nexus demo scheduled with COO and Finance Lead.',
        'Today · 9:42 AM'
      ]
    ]
  },
  {
    id: 'DL-2047',
    company: 'Cedar Athletics Group',
    initials: 'CA',
    contact: 'Leila Nasser',
    title: 'Federation Operations Director',
    email: 'leila@cedarathletics.example',
    phone: '+971 55 555 1082',
    brand: 'Vescio Sports',
    product: 'Vescio Vector',
    score: 91,
    stage: 'Proposal Sent',
    value: 42000,
    owner: 'SK',
    ownerUid: 'demo-sara',
    rep: 'Sara Karam',
    time: 'Today · 2:00 PM',
    nextFollowUpDate: daysFromNowYmd(1),
    followUpTask: 'Follow up with federation committee on 12-month Vector proposal',
    source: 'Inbound · Webinar',
    pain: 'Academy registrations, attendance, and athlete profiles live in separate sheets.',
    last: 'Proposal shared; awaiting federation committee feedback.',
    slaRisk: false,
    lastTouchedAt: hoursAgoIso(5),
    battlecard: null,
    outreachDraft: null,
    proposals: [],
    createdAt: '2026-06-28T11:40:00.000Z',
    timeline: [
      [
        'Lead enriched',
        'Maya Lin found 3 active academies and 1,200 registered athletes.',
        'Mon · 11:40 AM'
      ],
      [
        'Needs confirmed',
        'Sara Karam mapped federation approval process.',
        'Tue · 3:10 PM'
      ],
      [
        'Proposal sent',
        'Nadia Mansour prepared a 12-month Vector deployment proposal.',
        'Today · 8:55 AM'
      ]
    ]
  },
  {
    id: 'DL-2046',
    company: 'Meridian Retail Co.',
    initials: 'MR',
    contact: 'Fadi Haddad',
    title: 'VP, Retail Operations',
    email: 'fadi@meridianretail.example',
    phone: '+961 70 555 2221',
    brand: 'Vescio AI',
    product: 'Vescio Pulse',
    score: 86,
    stage: 'Negotiation',
    value: 31500,
    owner: 'OF',
    ownerUid: 'demo-omar',
    rep: 'Omar Farah',
    time: 'Today · 4:00 PM',
    nextFollowUpDate: daysFromNowYmd(0),
    followUpTask: 'Send revised multi-branch POS pricing and local support SLA',
    source: 'LinkedIn outbound',
    pain: 'Daily sales close and regional stock reconciliation take two days.',
    last: 'Asked for branch-level pricing and local support details.',
    slaRisk: true,
    lastTouchedAt: hoursAgoIso(29),
    battlecard: null,
    outreachDraft: null,
    proposals: [],
    createdAt: '2026-06-24T14:10:00.000Z',
    timeline: [
      [
        'Qualified',
        'Maya Lin tagged multi-branch POS replacement.',
        'Jun 24 · 2:10 PM'
      ],
      [
        'Pulse demo',
        'Demo completed across three branch workflows.',
        'Jun 27 · 10:30 AM'
      ],
      [
        'Commercial review',
        'Revised branch pricing requested.',
        'Jun 29 · 1:25 PM'
      ]
    ]
  },
  {
    id: 'DL-2045',
    company: 'Atlas Performance Lab',
    initials: 'AP',
    contact: 'Hana Saleh',
    title: 'Performance Director',
    email: 'hana@atlaslab.example',
    phone: '+962 79 555 6120',
    brand: 'Vescio Sports',
    product: 'Aureon Coach',
    score: 82,
    stage: 'Contacted',
    value: 27500,
    owner: 'SK',
    ownerUid: 'demo-sara',
    rep: 'Sara Karam',
    time: 'Tomorrow · 11:00 AM',
    nextFollowUpDate: daysFromNowYmd(1),
    followUpTask: 'Run 20-minute match-tagging video workflow demo',
    source: 'Coach referral',
    pain: 'Video review turnaround limits how many athletes the staff can support.',
    last: 'Requested a short walkthrough focused on match tagging.',
    slaRisk: false,
    lastTouchedAt: hoursAgoIso(31),
    battlecard: null,
    outreachDraft: null,
    proposals: [],
    createdAt: '2026-06-28T16:02:00.000Z',
    timeline: [
      [
        'Referred',
        'Existing club coach recommended a technical review.',
        'Jun 28 · 4:02 PM'
      ],
      [
        'Outreach drafted',
        'Ziad prepared personalized WhatsApp intro; awaiting rep review.',
        'Jun 29 · 9:10 AM'
      ]
    ]
  },
  {
    id: 'DL-2044',
    company: 'Alto Hospitality Network',
    initials: 'AH',
    contact: 'Nour Khoury',
    title: 'Group Finance Director',
    email: 'nour@altohospitality.example',
    phone: '+971 52 555 8170',
    brand: 'Vescio AI',
    product: 'Veleron BI',
    score: 77,
    stage: 'AI Qualified',
    value: 52000,
    owner: 'MK',
    ownerUid: 'demo-maya',
    rep: 'Maya Khoury',
    time: 'Tomorrow · 3:30 PM',
    nextFollowUpDate: daysFromNowYmd(1),
    followUpTask: 'Reach out to Group Finance Director with 11-venue BI benchmark',
    source: 'Website enquiry',
    pain: 'Leadership lacks one trusted view of performance across 11 venues.',
    last: 'AI research surfaced multi-entity reporting initiative in Q3.',
    slaRisk: false,
    lastTouchedAt: hoursAgoIso(9),
    battlecard: null,
    outreachDraft: null,
    proposals: [],
    createdAt: '2026-06-29T15:32:00.000Z',
    timeline: [
      [
        'Inbound captured',
        'Website enquiry from group finance director.',
        'Jun 29 · 3:32 PM'
      ],
      [
        'AI qualified',
        'Maya Lin scored 77/100; likely Veleron BI fit.',
        'Jun 29 · 3:39 PM'
      ]
    ]
  },
  {
    id: 'DL-2043',
    company: 'BluePeak Federation',
    initials: 'BF',
    contact: 'Yousef Mansour',
    title: 'Competition Secretary',
    email: 'yousef@bluepeak.example',
    phone: '+974 66 555 4090',
    brand: 'Vescio Sports',
    product: 'DOAT',
    score: 73,
    stage: 'New Lead',
    value: 19000,
    owner: 'UN',
    ownerUid: '',
    rep: 'Unassigned',
    time: 'Tomorrow · 9:30 AM',
    nextFollowUpDate: daysFromNowYmd(2),
    followUpTask: 'Claim lead and schedule DOAT tournament bracket walkthrough',
    source: 'Tournament inquiry',
    pain: 'Tournament scheduling and referee assignments are mostly manual.',
    last: 'Lead captured after regional federation workshop.',
    slaRisk: false,
    lastTouchedAt: hoursAgoIso(4),
    battlecard: null,
    outreachDraft: null,
    proposals: [],
    createdAt: '2026-06-30T08:16:00.000Z',
    timeline: [
      [
        'New enquiry',
        'Tournament platform overview requested.',
        'Jun 30 · 8:16 AM'
      ]
    ]
  },
  {
    id: 'DL-2042',
    company: 'Crestline Distribution',
    initials: 'CD',
    contact: 'Mira Saleh',
    title: 'Finance Controller',
    email: 'mira@crestline.example',
    phone: '+962 77 555 2901',
    brand: 'Vescio AI',
    product: 'Vescio Nexus',
    score: 68,
    stage: 'Proposal Sent',
    value: 47500,
    owner: 'MK',
    ownerUid: 'demo-maya',
    rep: 'Maya Khoury',
    time: 'Thu · 1:00 PM',
    nextFollowUpDate: daysFromNowYmd(2),
    followUpTask: 'Check internal sign-off status with Finance Controller',
    source: 'Industry event',
    pain: 'Month-end close relies on emailed spreadsheets and rekeying.',
    last: 'Proposal reviewed internally; decision expected next week.',
    slaRisk: false,
    lastTouchedAt: hoursAgoIso(36),
    battlecard: null,
    outreachDraft: null,
    proposals: [],
    createdAt: '2026-06-20T09:00:00.000Z',
    timeline: [
      [
        'Nexus opportunity',
        'Finance controller evaluating ERP consolidation.',
        'Jun 20 · 9:00 AM'
      ],
      [
        'Proposal delivered',
        'Nadia prepared scoped migration + support offer.',
        'Jun 26 · 2:10 PM'
      ]
    ]
  },
  {
    id: 'DL-2041',
    company: 'Saffron Youth Academy',
    initials: 'SY',
    contact: 'Rana Taha',
    title: 'Academy Director',
    email: 'rana@saffron.example',
    phone: '+971 54 555 4820',
    brand: 'Vescio Sports',
    product: 'Vescio Vector',
    score: 62,
    stage: 'Won',
    value: 24000,
    owner: 'SK',
    ownerUid: 'demo-sara',
    rep: 'Sara Karam',
    time: 'Closed · Jun 28',
    nextFollowUpDate: '',
    followUpTask: 'Onboarding handoff complete',
    source: 'Referral',
    pain: 'Needed one parent portal for attendance and payment tracking.',
    last: 'Won; onboarding handoff scheduled for next Monday.',
    slaRisk: false,
    lastTouchedAt: hoursAgoIso(12),
    battlecard: null,
    outreachDraft: null,
    proposals: [],
    createdAt: '2026-06-17T11:10:00.000Z',
    timeline: [
      [
        'Discovery',
        'Academy operations and parent communications reviewed.',
        'Jun 17 · 11:10 AM'
      ],
      [
        'Closed won',
        'Annual Vector plan signed.',
        'Jun 28 · 4:45 PM'
      ]
    ]
  }
];

export const SEED_ACTIVITIES = [
  {
    id: 'ACT-1004',
    actor: 'Maya Lin',
    action: 'qualified 3 new enterprise leads',
    time: '4 min ago',
    brand: 'Vescio AI',
    createdAt: '2026-06-30T09:56:00.000Z'
  },
  {
    id: 'ACT-1003',
    actor: 'Nadia Mansour',
    action: 'prepared a Vector proposal draft',
    time: '28 min ago',
    brand: 'Vescio Sports',
    createdAt: '2026-06-30T09:32:00.000Z'
  },
  {
    id: 'ACT-1002',
    actor: 'David Park',
    action: 'flagged a rising SLA risk for Omar Farah',
    time: '52 min ago',
    brand: 'Vescio AI',
    createdAt: '2026-06-30T09:08:00.000Z'
  },
  {
    id: 'ACT-1001',
    actor: 'Elena Vance',
    action: 'closed the weekly sprint review',
    time: '1 hr ago',
    brand: 'All Brands',
    createdAt: '2026-06-30T08:55:00.000Z'
  }
];

export const SEED_ALERTS = [
  {
    id: 'AL-03',
    severity: 'blue',
    icon: 'trend',
    title: 'Sports broad audience above target CPA',
    desc: 'David Park recommends a reversible budget shift to federation cohorts',
    time: '10:18 AM',
    brand: 'Vescio Sports'
  }
];

export const SEED_NUDGES = [];

export const DEMO_USERS = [
  {
    uid: 'demo-ceo',
    name: 'Georges Khoury',
    email: 'georges@vescio.ai',
    role: 'ceo',
    roleLabel: 'CEO · Workspace owner',
    initials: 'GK',
    repCode: 'GK',
    brandFocus: 'All Brands'
  },
  {
    uid: 'demo-omar',
    name: 'Omar Farah',
    email: 'omar@vescio.ai',
    role: 'salesman',
    roleLabel: 'Enterprise sales · Vescio AI',
    initials: 'OF',
    repCode: 'OF',
    brandFocus: 'Vescio AI'
  },
  {
    uid: 'demo-sara',
    name: 'Sara Karam',
    email: 'sara@vescio.ai',
    role: 'salesman',
    roleLabel: 'Sports sales · Vescio Sports',
    initials: 'SK',
    repCode: 'SK',
    brandFocus: 'Vescio Sports'
  }
];

export const SEED_CAMPAIGNS = {
  activeSprint: {
    id: 'active-sprint',
    title: 'Make the month-end close less painful',
    brand: 'Vescio AI',
    ownerAgent: 'Elena Vance',
    objective: 'Generate qualified Vescio Nexus ERP demos across multi-location Gulf operators.',
    budget: '$8,400',
    period: 'Week 27 · June 30 – July 4',
    status: 'ON TRACK',
    tasks: [
      {
        ownerAgent: 'Tariq Haddad',
        title: 'Publish 2 executive POV LinkedIn posts on multi-entity close',
        channel: 'LinkedIn',
        dueDay: 'Mon',
        done: true
      },
      {
        ownerAgent: 'Maya Lin',
        title: 'Enrich and score 65 Gulf distributor target accounts',
        channel: 'Email',
        dueDay: 'Tue',
        done: true
      },
      {
        ownerAgent: 'Nadia Mansour',
        title: 'Finalize CFO ROI comparison deck & Nexus pricing sheet',
        channel: 'Email',
        dueDay: 'Wed',
        done: true
      },
      {
        ownerAgent: 'Ziad',
        title: 'Prepare 14 rep-reviewed WhatsApp follow-ups for warm leads',
        channel: 'WhatsApp',
        dueDay: 'Thu',
        done: false
      },
      {
        ownerAgent: 'David Park',
        title: 'Audit LinkedIn cost-per-demo and rep SLA adherence',
        channel: 'LinkedIn',
        dueDay: 'Fri',
        done: false
      }
    ],
    updatedAt: '2026-06-30T08:30:00.000Z'
  },
  calendars: {
    'Vescio AI': [
      {
        id: 'CAL-AI-1',
        day: 'Mon',
        timeSlot: '09:00',
        channel: 'LinkedIn',
        title: 'Executive POV: Why 4-location close still takes 9 days',
        hook: 'Most finance teams do not have an accounting problem—they have a disconnected systems problem.',
        copy: 'Across multi-branch businesses, month-end close slows down because POS, inventory, and finance live in separate spreadsheets. Vescio Nexus brings operations and finance into one real-time ledger so leadership reviews clean numbers on day one, not day nine.',
        cta: 'Book a 20-minute Vescio Nexus architecture walkthrough.',
        visualBrief: 'Clean dark-navy editorial graphic showing 4 branch nodes converging into one teal Vescio Nexus ledger.',
        status: 'Draft ready'
      },
      {
        id: 'CAL-AI-2',
        day: 'Mon',
        timeSlot: '15:00',
        channel: 'Email',
        title: 'Executive roundtable invite: Multi-entity ERP',
        hook: 'Private 30-minute CFO briefing on unifying finance & stock across branches.',
        copy: 'Hi {{FirstName}} — We are hosting a small operational briefing for finance and operations leaders managing 3+ locations. We will walk through how teams cut manual reconciliation by 60% with Vescio Nexus and Veleron BI.',
        cta: 'Reply "YES" to reserve one of 12 executive seats.',
        visualBrief: 'Minimal plain-text executive email header with subtle teal accent rule.',
        status: 'Segment ready'
      },
      {
        id: 'CAL-AI-3',
        day: 'Tue',
        timeSlot: '12:00',
        channel: 'WhatsApp',
        title: 'Rep follow-up: Retail POS branch sync',
        hook: 'Quick branch-reconciliation checklist from our Pulse walkthrough.',
        copy: 'Hi {{FirstName}}, following up on our Vescio Pulse conversation—here is the 1-page breakdown of how daily branch closes sync directly into finance without rekeying. Happy to review with your operations lead this week.',
        cta: 'Would Thursday at 11 AM work for a 15-minute review?',
        visualBrief: 'Text-first WhatsApp draft paired with 1-page PDF summary attachment.',
        status: 'Draft only'
      },
      {
        id: 'CAL-AI-4',
        day: 'Wed',
        timeSlot: '09:00',
        channel: 'LinkedIn',
        title: 'ERP insight: Real-time margin visibility with Veleron BI',
        hook: 'If you wait until month-end to spot branch leakage, you already paid for it.',
        copy: 'Veleron BI sits natively on top of Vescio Nexus and Pulse to surface daily gross margin, stock drift, and branch velocity in one executive console—zero CSV exports required.',
        cta: 'See the live executive dashboard template.',
        visualBrief: 'Crisp UI crop of Veleron BI KPI strip with teal trend line on light canvas.',
        status: 'Needs review'
      },
      {
        id: 'CAL-AI-5',
        day: 'Thu',
        timeSlot: '12:00',
        channel: 'LinkedIn',
        title: 'Carousel: 5-step month-end close transformation',
        hook: 'Swipe through how growing operators cut close cycles from 10 days to 48 hours.',
        copy: 'Slide 1: The hidden cost of spreadsheet close. Slide 2: Unified branch POS capture. Slide 3: Automated inventory valuation. Slide 4: Live multi-entity consolidation. Slide 5: Executive KPI clarity with Vescio Nexus.',
        cta: 'Download the CFO migration checklist.',
        visualBrief: '5-slide minimalist enterprise carousel in navy, warm off-white, and Vescio teal.',
        status: 'CEO review'
      },
      {
        id: 'CAL-AI-6',
        day: 'Thu',
        timeSlot: '15:00',
        channel: 'Instagram',
        title: 'Pulse branch story: Retail operations speed',
        hook: 'From 3 disconnected tools to one calm retail close.',
        copy: 'Retail leaders choose Vescio Pulse to keep checkout fast at the counter and stock accurate across every branch in real time.',
        cta: 'Tap the link in bio to explore Vescio Pulse.',
        visualBrief: 'Vertical editorial split-frame showing sleek counter POS and live stock dashboard.',
        status: 'Asset brief'
      },
      {
        id: 'CAL-AI-7',
        day: 'Fri',
        timeSlot: '09:00',
        channel: 'Email',
        title: 'Buyer checklist: Choosing an ERP without 12-month drag',
        hook: 'A practical 7-question checklist for COOs evaluating ERP consolidation.',
        copy: 'Before committing to a bloated legacy implementation, verify phased rollout timelines, local support SLAs, and native POS/BI integration. Here is the exact checklist our implementation architects use with Vescio Nexus clients.',
        cta: 'Download the 7-point ERP evaluation guide.',
        visualBrief: 'Clean editorial email card with numbered checklist preview.',
        status: 'Approved draft'
      }
    ],
    'Vescio Sports': [
      {
        id: 'CAL-SP-1',
        day: 'Mon',
        timeSlot: '09:00',
        channel: 'LinkedIn',
        title: 'Academy ERP POV: One record from tryout to pro pathway',
        hook: 'Growing academies should not run 1,200 athletes out of scattered spreadsheets.',
        copy: 'Vescio Vector connects registrations, attendance, fee tracking, and athlete development profiles into one calm platform built specifically for academies and federations.',
        cta: 'Schedule a Vescio Vector academy walkthrough.',
        visualBrief: 'Editorial dark-navy and warm terracotta visual showing athlete profile & attendance sync.',
        status: 'Draft ready'
      },
      {
        id: 'CAL-SP-2',
        day: 'Tue',
        timeSlot: '12:00',
        channel: 'WhatsApp',
        title: 'Coach intro: Match tagging turnaround with Aureon Coach',
        hook: 'Cut post-match video review prep in half this season.',
        copy: 'Hi Coach {{FirstName}}, sharing a 90-second clip of how performance staffs use Aureon Coach to tag match phases and share individual clips with athletes right after the final whistle.',
        cta: 'Want to test Aureon Coach on one of your recent match clips?',
        visualBrief: 'Short 45-second screen recording clip of Aureon Coach timeline tagging.',
        status: 'Draft only'
      },
      {
        id: 'CAL-SP-3',
        day: 'Wed',
        timeSlot: '09:00',
        channel: 'Instagram',
        title: 'Academy director story (EN/AR)',
        hook: 'How Saffron Youth Academy unified parent updates, attendance & renewals.',
        copy: 'Before Vescio Vector, coaches chased attendance sheets and parents waited on manual payment receipts. Now every session, milestone, and renewal lives in one place.',
        cta: 'DM "VECTOR" for a tailored academy demo.',
        visualBrief: 'Bilingual EN/AR quote card with warm amber accent bar and academy training photo.',
        status: 'Needs review'
      },
      {
        id: 'CAL-SP-4',
        day: 'Thu',
        timeSlot: '12:00',
        channel: 'LinkedIn',
        title: 'Federation operations: Scheduling tournaments without chaos',
        hook: 'Bracket changes, referee assignments, and live standings—synced in minutes.',
        copy: 'DOAT powers regional tournaments and federation calendars so competition secretaries spend time elevating the sport instead of fixing broken bracket sheets.',
        cta: 'Explore DOAT for your upcoming federation calendar.',
        visualBrief: 'Structured tournament bracket & referee assignment UI preview.',
        status: 'CEO review'
      },
      {
        id: 'CAL-SP-5',
        day: 'Thu',
        timeSlot: '15:00',
        channel: 'Instagram',
        title: 'Aureon Coach video demo reel',
        hook: 'Give every athlete clear, visual feedback before the next training session.',
        copy: 'Tag tactical moments in seconds and send personalized clip playlists directly to players and staff with Aureon Coach.',
        cta: 'Book a live performance lab demo.',
        visualBrief: 'Fast-paced 25s reel showing match clip -> tactical tag -> athlete mobile playback.',
        status: 'Asset brief'
      },
      {
        id: 'CAL-SP-6',
        day: 'Fri',
        timeSlot: '09:00',
        channel: 'Email',
        title: 'Academy operations checklist: Preparing for the new season',
        hook: '5 operational bottlenecks to fix before fall registrations open.',
        copy: 'From parent onboarding to coach rosters and renewal tracking, here is how top regional academies streamline operations ahead of peak registration weeks with Vescio Vector.',
        cta: 'Get the pre-season operations checklist.',
        visualBrief: 'Clean newsletter card with warm Vescio Sports accent stripe.',
        status: 'Approved draft'
      }
    ]
  }
};

