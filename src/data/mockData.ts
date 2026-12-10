export type PracticeArea =
  | 'Housing & Rent'
  | 'Traffic & Cyber'
  | 'Employment & Labour'
  | 'Consumer & Notices'
  | 'Property & RERA'
  | 'Notices & Criminal'

export const PRACTICE_AREAS: PracticeArea[] = [
  'Housing & Rent',
  'Traffic & Cyber',
  'Employment & Labour',
  'Consumer & Notices',
  'Property & RERA',
  'Notices & Criminal',
]

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  citations?: string[]
  modelUsed?: string
  isInitialAnalysis?: boolean
  kind?: 'chat' | 'lawyer-request'
  requestId?: string
  reaction?: 'up' | 'down'
}

export interface LawyerRequest {
  id: string
  caseId: string
  caseTitle: string
  matter: string
  city: string
  userEmail: string
  userName: string
  message: string
  status: 'NEW' | 'REVIEWING' | 'ROUTED'
  createdAt: string
  routedAt?: string
  assignedAdvocateIds: string[]
  note?: string
}

export interface CaseDocument {
  id: string
  name: string
  meta: string
  contentPreview?: string
}

export interface CaseFile {
  id: string
  title: string
  city: string
  status: 'OPEN' | 'DRAFT'
  matter: string
  locationLabel: string
  amountLabel: string
  strengthScore: number
  strengthLabel: 'STRONG' | 'MODERATE' | 'EARLY'
  limitation: string
  nextStep: string
  forum: string
  overdue?: string
  messages: ChatMessage[]
  documents: CaseDocument[]
  whatTheySee: string[]
}

export interface AdvocateProfile {
  id: string
  initials: string
  name: string
  subtitle: string
  practiceArea: PracticeArea
  city: string
  courts: string[]
  languages: string
  experienceYears: number
  consultationFormat: string
  fee: string
  feeAmount: number
  nextAvailable: string
  availableThisWeek: boolean
  bio: string
  barCouncilId: string
  /** @deprecated Under BCI Rule 36, NEVER render matchPercent/fit % in UI. */
  matchPercent?: number
}

export interface LandingScenario {
  id: string
  num: string
  title: string
  practiceArea: PracticeArea
  shortDesc: string
  prompt: string
  statutes: string[]
  evidenceChecklist: string[]
  typicalForum: string
  limitationNote: string
}

export interface CapabilityBadge {
  label: string
  kind: 'live' | 'roadmap'
}

export interface CapabilityItem {
  id: string
  title: string
  detail: string
  badges: CapabilityBadge[]
}

export const DEMO_CREDENTIALS = {
  email: 'rahul@vakeelapp.in',
  password: 'Vakeel@2026',
  name: 'Rahul A.',
  city: 'Mumbai, Maharashtra',
  language: 'English',
  plan: 'Free plan',
}

/** Temporary local admin account for the browser-only preview. Not a real backend role. */
export const ADMIN_CREDENTIALS = {
  email: 'admin@vakeelapp.in',
  password: 'Admin@2026',
  name: 'Vakeel Admin',
  city: 'Mumbai, Maharashtra',
  language: 'English',
  plan: 'Admin (temporary)',
}

export const INITIAL_CASES: CaseFile[] = [
  {
    id: 'security-deposit',
    title: 'Security deposit',
    city: 'Mumbai',
    status: 'OPEN',
    matter: 'Security deposit recovery',
    locationLabel: 'Mumbai, Maharashtra',
    amountLabel: '₹80,000',
    strengthScore: 82,
    strengthLabel: 'STRONG',
    limitation: '3 years',
    nextStep: 'Demand notice',
    forum: 'Rent Authority',
    overdue: '3 months',
    documents: [
      { id: 'doc-1', name: 'Rent agreement.pdf', meta: '1.2 MB · Uploaded today' },
      { id: 'doc-2', name: 'WhatsApp chats', meta: '24 screenshots · Uploaded today' },
    ],
    whatTheySee: [
      'Your question, summarised',
      'Rent agreement + 24 chats',
      'No phone number until you agree',
    ],
    messages: [
      {
        id: 'm-1',
        role: 'user',
        content:
          "My landlord won't return my ₹80,000 security deposit in Mumbai. It has been 3 months since I handed over the keys.",
        timestamp: 'TODAY · 9:41 AM',
      },
      {
        id: 'm-2',
        role: 'assistant',
        content:
          'Your landlord has to return the deposit after deducting only damage he can prove. In Mumbai, the Model Tenancy Act, 2021 and your rent agreement govern this. Keeping it for three months without a written reason is not allowed.',
        timestamp: 'TODAY · 9:41 AM',
        isInitialAnalysis: true,
        citations: ['Model Tenancy Act, 2021', 'Maharashtra Rent Control Act, 1999'],
      },
    ],
  },
  {
    id: 'drunk-driving-challan',
    title: 'Traffic e-challan dispute',
    city: 'Delhi',
    status: 'DRAFT',
    matter: 'Traffic e-challan dispute',
    locationLabel: 'New Delhi',
    amountLabel: '₹10,000',
    strengthScore: 68,
    strengthLabel: 'MODERATE',
    limitation: '60 days',
    nextStep: 'Virtual Traffic Court',
    forum: 'Virtual Traffic Court',
    overdue: '12 days',
    documents: [
      { id: 'doc-3', name: 'Parivahan e-Challan.pdf', meta: '420 KB · Saved draft' },
    ],
    whatTheySee: [
      'Your question, summarised',
      'Parivahan e-Challan.pdf',
      'No phone number until you agree',
    ],
    messages: [
      {
        id: 'm-dd-1',
        role: 'user',
        content:
          'I got a traffic challan in Delhi and I am unsure whether to contest it in Lok Adalat or Virtual Court.',
        timestamp: 'YESTERDAY',
      },
      {
        id: 'm-dd-2',
        role: 'assistant',
        content:
          'Under the Motor Vehicles Act, 1988 (amended 2019), notice challans without an on-spot breathalyser or court-mandated offence can often be contested on the Parivahan portal or settled at a Lok Adalat. However, Section 185 (drunk driving) usually requires personal appearance before a Magistrate rather than online settlement. Share what section is printed on the challan and I will break down your exact options.',
        timestamp: 'YESTERDAY',
        isInitialAnalysis: true,
        citations: ['Motor Vehicles Act, 1988 · §185 & §200'],
      },
    ],
  },
  {
    id: 'salary-not-paid',
    title: 'Salary not paid',
    city: 'Bengaluru',
    status: 'OPEN',
    matter: 'Unpaid salary recovery',
    locationLabel: 'Bengaluru, Karnataka',
    amountLabel: '₹1,40,000',
    strengthScore: 79,
    strengthLabel: 'STRONG',
    limitation: '3 years',
    nextStep: 'Legal notice to HR',
    forum: 'Labour Commissioner',
    overdue: '2 months',
    documents: [
      { id: 'doc-4', name: 'Offer_Letter_Signed.pdf', meta: '890 KB · Uploaded' },
      { id: 'doc-5', name: 'Last_3_Payslips.pdf', meta: '640 KB · Uploaded' },
    ],
    whatTheySee: [
      'Your question, summarised',
      'Offer letter + 3 payslips',
      'No phone number until you agree',
    ],
    messages: [
      {
        id: 'm-sal-1',
        role: 'user',
        content:
          'My employer in Bengaluru has not paid my salary for the last two months even though I served my notice period.',
        timestamp: '2 DAYS AGO',
      },
      {
        id: 'm-sal-2',
        role: 'assistant',
        content:
          'Once you have completed your notice period and worked those days, your earned salary cannot be arbitrarily withheld. Depending on your role and salary structure, remedies exist under the Karnataka Shops and Commercial Establishments Act, 1961, the Payment of Wages Act, or a civil recovery suit after sending a formal demand notice.',
        timestamp: '2 DAYS AGO',
        isInitialAnalysis: true,
        citations: ['Karnataka Shops & Establishments Act', 'Payment of Wages Act'],
      },
    ],
  },
]

export const ADVOCATES_LIST: AdvocateProfile[] = [
  {
    id: 'ananya-verma',
    initials: 'AV',
    name: 'Adv. Ananya Verma',
    subtitle: 'Housing & Rent · Madras High Court · 12 yrs',
    practiceArea: 'Housing & Rent',
    city: 'Chennai',
    courts: ['Madras High Court', 'Chennai Rent Authority', 'City Civil Court'],
    languages: 'English, Tamil',
    experienceYears: 12,
    consultationFormat: 'Online video · Chambers',
    fee: '₹1,500 / 30 min consult',
    feeAmount: 1500,
    nextAvailable: 'Tomorrow, 11:00 AM',
    availableThisWeek: true,
    barCouncilId: 'Sample Profile · Verification Pending',
    bio: 'Handles residential lease disputes, security deposit recovery notices, and Rent Authority filings across Chennai.',
  },
  {
    id: 'vikram-rao',
    initials: 'VR',
    name: 'Adv. Vikram Rao',
    subtitle: 'Traffic & Cyber · Karnataka High Court · 7 yrs',
    practiceArea: 'Traffic & Cyber',
    city: 'Bengaluru',
    courts: ['Karnataka High Court', 'Bengaluru Magistrate Court'],
    languages: 'English, Kannada',
    experienceYears: 7,
    consultationFormat: 'Online video · Chambers',
    fee: '₹750 / 30 min consult',
    feeAmount: 750,
    nextAvailable: 'Today, 6:00 PM',
    availableThisWeek: true,
    barCouncilId: 'Sample Profile · Verification Pending',
    bio: 'Advises on contested traffic e-challans, Virtual Traffic Court appearances, and cyber-fraud bank freeze representations.',
  },
  {
    id: 'meera-nair',
    initials: 'MN',
    name: 'Adv. Meera Nair',
    subtitle: 'Employment & Labour · Delhi High Court · 19 yrs',
    practiceArea: 'Employment & Labour',
    city: 'New Delhi',
    courts: ['Delhi High Court', 'Labour Commissionerate Delhi'],
    languages: 'English, Malayalam',
    experienceYears: 19,
    consultationFormat: 'Online video · Chambers',
    fee: '₹2,500 / 30 min consult',
    feeAmount: 2500,
    nextAvailable: 'Thu, 10:30 AM',
    availableThisWeek: true,
    barCouncilId: 'Sample Profile · Verification Pending',
    bio: 'Represents employees and executives in unpaid full-and-final salary claims, relieving letter disputes, and Labour Commissioner proceedings.',
  },
  {
    id: 'rohan-kulkarni',
    initials: 'RK',
    name: 'Adv. Rohan Kulkarni',
    subtitle: 'Consumer & Notices · City Civil Court · 9 yrs',
    practiceArea: 'Consumer & Notices',
    city: 'Mumbai',
    courts: ['Mumbai Suburban Consumer Commission', 'Bombay City Civil Court'],
    languages: 'English, Marathi',
    experienceYears: 9,
    consultationFormat: 'Online video · Chambers',
    fee: '₹1,200 / 30 min consult',
    feeAmount: 1200,
    nextAvailable: 'Tomorrow, 4:00 PM',
    availableThisWeek: true,
    barCouncilId: 'Sample Profile · Verification Pending',
    bio: 'Drafts pre-litigation demand notices and conducts e-Daakhil filings for defective goods, airline/service refunds, and warranty refusals.',
  },
  {
    id: 'kavita-deshmukh',
    initials: 'KD',
    name: 'Adv. Kavita Deshmukh',
    subtitle: 'Property & RERA · Bombay High Court · 14 yrs',
    practiceArea: 'Property & RERA',
    city: 'Mumbai',
    courts: ['Bombay High Court', 'MahaRERA Appellate Tribunal', 'Small Causes Court Mumbai'],
    languages: 'English, Marathi',
    experienceYears: 14,
    consultationFormat: 'Online video · Chambers',
    fee: '₹2,000 / 30 min consult',
    feeAmount: 2000,
    nextAvailable: 'Fri, 11:30 AM',
    availableThisWeek: true,
    barCouncilId: 'Sample Profile · Verification Pending',
    bio: 'Focuses on delayed possession RERA complaints, builder refund claims, housing society NOC disputes, and leave-and-license audits.',
  },
  {
    id: 'siddharth-menon',
    initials: 'SM',
    name: 'Adv. Siddharth Menon',
    subtitle: 'Notices & Criminal · Karnataka High Court · 11 yrs',
    practiceArea: 'Notices & Criminal',
    city: 'Bengaluru',
    courts: ['Karnataka High Court', 'Bengaluru ACMM Court'],
    languages: 'English, Tamil, Malayalam',
    experienceYears: 11,
    consultationFormat: 'Online video · Chambers',
    fee: '₹1,800 / 30 min consult',
    feeAmount: 1800,
    nextAvailable: 'Mon, 12:00 PM',
    availableThisWeek: false,
    barCouncilId: 'Sample Profile · Verification Pending',
    bio: 'Handles Section 138 cheque bounce notices, statutory reply timelines, and criminal complaint quashing or bail consultations.',
  },
]

export const SAMPLE_PROMPTS = [
  "My landlord won't return my ₹80,000 security deposit",
  'I got a challan for a car I sold last year',
  "My employer hasn't paid salary for two months",
]

export const LANDING_TOPICS = [
  'Traffic & e-Challans',
  'Rent & Security Deposits',
  'Unpaid Salary & F&F',
  'Legal Notices & Replies',
  'Consumer Complaints',
  'Property & RERA',
]

export const LANDING_SCENARIOS: LandingScenario[] = [
  {
    id: 'traffic',
    num: '01',
    title: 'Traffic stops & e-Challans',
    practiceArea: 'Traffic & Cyber',
    shortDesc: 'Roadside fines, DigiLocker validity, Virtual Traffic Court, and Lok Adalat.',
    prompt:
      'I received a traffic e-challan in Bengaluru for a vehicle I sold last year. How do I contest it?',
    statutes: ['Motor Vehicles Act, 1988 (§50 & §200)', 'Central Motor Vehicles Rules'],
    evidenceChecklist: [
      'Parivahan e-Challan screenshot with date, time, and section',
      'Sale receipt, Form 29/30 acknowledgement, or RC transfer proof',
      'DigiLocker / mParivahan registration and insurance record',
    ],
    typicalForum: 'Virtual Traffic Court / Lok Adalat',
    limitationNote: 'Check the Parivahan notice window (commonly 60 days before court referral).',
  },
  {
    id: 'rent',
    num: '02',
    title: 'Rent, deposits & eviction',
    practiceArea: 'Housing & Rent',
    shortDesc: 'Withheld security deposits, unfair deductions, and tenancy notices.',
    prompt:
      "My Mumbai landlord hasn't returned my ₹80,000 security deposit 45 days after key handover.",
    statutes: ['Model Tenancy Act, 2021', 'Maharashtra Rent Control Act, 1999'],
    evidenceChecklist: [
      'Signed leave-and-license or rent agreement',
      'Key handover WhatsApp/email confirmation and move-out photos',
      'UPI or bank transfer receipts for the original deposit',
    ],
    typicalForum: 'Rent Authority / Small Causes Court',
    limitationNote: 'Civil money recovery generally carries a 3-year limitation window.',
  },
  {
    id: 'salary',
    num: '03',
    title: 'Unpaid salary & employment',
    practiceArea: 'Employment & Labour',
    shortDesc: 'Delayed full-and-final dues, bond clauses, and Labour Commissioner steps.',
    prompt:
      'My employer in Delhi withheld two months of salary after I completed my notice period.',
    statutes: ['Payment of Wages Act, 1936', 'State Shops & Establishments Act'],
    evidenceChecklist: [
      'Offer letter, appointment terms, and last 3 payslips',
      'Resignation email and HR exit-clearance acknowledgement',
      'Written follow-up requesting full-and-final settlement',
    ],
    typicalForum: 'Labour Commissioner / Civil Recovery Court',
    limitationNote: 'Statutory wage claims can have shorter deadlines (often 12 months); check early.',
  },
  {
    id: 'notices',
    num: '04',
    title: 'Notices & legal letters',
    practiceArea: 'Notices & Criminal',
    shortDesc: 'Plain-language breakdown of Section 138, civil demands, and reply timelines.',
    prompt:
      'I received a Section 138 cheque bounce notice by Speed Post yesterday. What deadlines apply?',
    statutes: ['Negotiable Instruments Act, 1881 (§138)', 'BNSS, 2023'],
    evidenceChecklist: [
      'Envelope showing Speed Post / courier delivery date',
      'Full copy of the notice and bank return memo',
      'Underlying invoice, agreement, or WhatsApp payment trail',
    ],
    typicalForum: 'Magistrate Court (MM / JMFC) / Civil Court',
    limitationNote: 'Section 138 notices carry strict 15-day payment and 30-day filing clocks.',
  },
  {
    id: 'consumer',
    num: '05',
    title: 'Consumer disputes',
    practiceArea: 'Consumer & Notices',
    shortDesc: 'Defective products, denied warranties, service failures, and e-Daakhil complaints.',
    prompt:
      'An e-commerce seller refused a refund for a defective laptop delivered 10 days ago. What can I file?',
    statutes: ['Consumer Protection Act, 2019', 'Consumer Protection (E-Commerce) Rules, 2020'],
    evidenceChecklist: [
      'Tax invoice, order ID, and delivery receipt',
      'Defect photos/video and support ticket transcripts',
      'Written 15-day grievance escalation to the Grievance Officer',
    ],
    typicalForum: 'National Consumer Helpline / e-Daakhil District Commission',
    limitationNote: 'Consumer complaints must generally be filed within 2 years from cause of action.',
  },
  {
    id: 'property',
    num: '06',
    title: 'Property & RERA matters',
    practiceArea: 'Property & RERA',
    shortDesc: 'Builder possession delays, RERA refund interest, and housing society disputes.',
    prompt:
      'My builder has delayed flat possession by 18 months past the agreement date. What are my RERA options?',
    statutes: ['RERA Act, 2016 (§18)', 'Transfer of Property Act, 1882'],
    evidenceChecklist: [
      'Registered Agreement for Sale showing possession date',
      'Payment ledger and demand letters from the builder',
      'Project RERA registration number and quarterly status page',
    ],
    typicalForum: 'State RERA Authority / Adjudicating Officer',
    limitationNote: 'Review RERA registration validity and written extension clauses before filing.',
  },
]

export const CAPABILITIES_LIST: CapabilityItem[] = [
  {
    id: 'qa',
    title: 'Plain-language Indian legal Q&A',
    detail:
      'Ask questions in English or Tamil (தமிழ்) and receive structured statutory context, limitation checks, and next-step options.',
    badges: [{ label: 'Live', kind: 'live' }],
  },
  {
    id: 'voice',
    title: 'Two-way Wakil Voice conversation',
    detail:
      'Speak your dispute out loud with Cartesia or browser speech fallback; every spoken turn saves cleanly into your written thread.',
    badges: [{ label: 'Live · Mic or text fallback', kind: 'live' }],
  },
  {
    id: 'drafts',
    title: 'Notice & letter drafting (Draft Canvas)',
    detail:
      'Generate editable demand notices, HR escalations, or consumer letters inside a split canvas and export as .txt.',
    badges: [{ label: 'Live · .txt export', kind: 'live' }],
  },
  {
    id: 'briefs',
    title: 'Structured case brief & readiness checklist',
    detail:
      'Organise facts, city, rupee amount, missing records, and a preview of what an advocate would see before you confirm sharing.',
    badges: [{ label: 'Live', kind: 'live' }],
  },
  {
    id: 'citations',
    title: 'Statutory reference extraction',
    detail:
      'Highlights Indian Acts referenced in Wakil’s reply today; a verified statutory text and case-law lookup database is on our roadmap.',
    badges: [
      { label: 'Live · AI-assisted', kind: 'live' },
      { label: 'Verified Statute DB · Roadmap', kind: 'roadmap' },
    ],
  },
  {
    id: 'docs',
    title: 'Document review & clause context',
    detail:
      'Reads plain-text files (.txt, .md, .csv) up to 3,000 characters and pasted clauses now; scanned PDF and image OCR is on our roadmap.',
    badges: [
      { label: 'Live · Text & pasted clauses', kind: 'live' },
      { label: 'PDF / Image OCR · Roadmap', kind: 'roadmap' },
    ],
  },
  {
    id: 'timeline',
    title: 'Case timeline & limitation pointers',
    detail:
      'Surfaces common limitation windows inside chat briefs today; an interactive visual deadline builder is on our roadmap.',
    badges: [
      { label: 'Live · Chat summary', kind: 'live' },
      { label: 'Visual Timeline · Roadmap', kind: 'roadmap' },
    ],
  },
]

export const LANDING_FAQS = [
  {
    q: 'Do I need to create an account before asking a question?',
    a: 'No. You can test a question directly in the interactive demo above or open the full Wakil workspace (/app) right away as a guest. Creating a local account is optional.',
  },
  {
    q: 'Is Wakil giving me formal legal advice?',
    a: 'No. Wakil provides plain-language Indian legal information, Act pointers, and draft templates to help you prepare. It is not an advocate, creates no lawyer-client relationship, and should not replace formal counsel—especially for arrests, FIRs, or court deadlines.',
  },
  {
    q: 'Can I use Tamil or voice instead of typing?',
    a: 'Yes. You can switch between English and Tamil (தமிழ்) in both the demo and workspace. Wakil Voice supports continuous hands-free microphone conversations with a built-in typed fallback if your mic is unavailable.',
  },
  {
    q: 'What files can Wakil read right now?',
    a: 'Text files (.txt, .md, .csv, .json, .log) are read up to 3,000 characters into your chat context. Binary PDFs and images attach as file metadata only right now—PDF/image OCR is on our roadmap, so paste key clauses into chat if you want Wakil to review them.',
  },
  {
    q: 'Are the advocate profiles live and Bar-verified?',
    a: 'Not yet. The 6 advocate profiles across this page and /app/advocates are sample profiles demonstrating neutral, Bar Council Rule 36–compliant discovery with fixed ₹X / 30 min consult fees and zero star ratings or paid rankings. Consult requests in this preview are saved locally in your browser.',
  },
  {
    q: 'How are my questions and documents handled?',
    a: 'In this preview, your case threads, drafts, and profile preferences stay in your browser’s localStorage. When you submit a chat or voice turn, only your prompt and attached text snippets are sent over HTTPS to the configured AI/voice service to generate replies. Advocates never see your brief unless you review and confirm sharing.',
  },
]
