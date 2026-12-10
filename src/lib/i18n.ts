export type LanguageMode = 'English' | 'Tamil'

export function normalizeLanguageMode(val: string | null | undefined): LanguageMode {
  return val === 'Tamil' || val === 'ta' ? 'Tamil' : 'English'
}

export function getSpeechLangCode(mode: LanguageMode): 'en-IN' | 'ta-IN' {
  return mode === 'Tamil' ? 'ta-IN' : 'en-IN'
}

export function getCartesiaLangCode(mode: LanguageMode): 'en' | 'ta' {
  return mode === 'Tamil' ? 'ta' : 'en'
}

export interface AppTranslations {
  mode: LanguageMode
  shell: {
    skipToContent: string
    closeMenu: string
    openMenu: string
    back: string
    newChat: string
    searchLaw: string
    adminDashboard: string
    searchChatsPlaceholder: string
    clearSearch: string
    openPaletteTooltip: string
    today: string
    previous: string
    noMatchingChats: string
    guestWorkspace: string
    savedInBrowser: string
    signIn: string
    signOut: string
    deleteBtn: string
    cancelBtn: string
    renameChat: string
    deleteChat: string
    chatDeletedToast: string
    languageTooltipPrefix: string
    languageBadge: string
    languageToggleAria: string
    languageSwitchedToast: string
    copyLinkTooltip: string
    copiedLinkToast: string
    clipboardUnavailableToast: string
    copyFailedToast: string
    togglePanelTooltip: string
  }
  command: {
    dialogLabel: string
    searchPlaceholder: string
    empty: string
    groupWorkspace: string
    newChat: string
    switchLang: string
    goHome: string
    groupStarters: string
    starterRent: string
    starterRentPrompt: string
    starterSalary: string
    starterSalaryPrompt: string
    starterChallan: string
    starterChallanPrompt: string
    groupCases: string
    langSwitchedToast: string
  }
  voice: {
    dialogAria: string
    brandTitle: string
    chooseVoiceAria: string
    langBtnLabel: string
    handsFreeLabel: string
    handsFreeOn: string
    handsFreeOff: string
    micGatedBadge: string
    bargeInArmed: string
    statusIdle: string
    statusListening: string
    statusListeningManual: string
    statusThinking: string
    statusSpeaking: string
    listenAgain: string
    sendNow: string
    stopSpeaking: string
    tapToTalk: string
    muteAria: string
    unmuteAria: string
    closeAria: string
    recentContext: string
    typedPlaceholder: string
    typedSendAria: string
    noSpeechCaptured: string
    unableToReach: string
    autoplayBlocked: string
    playbackFailed: string
  }
  wakilMode: {
    switchAriaLabel: string
    switchedToastPrefix: string
    offlinePreview: string
    samplePreview: string
    scopeGuardLabel: string
    modes: Record<'wakil-pro' | 'wakil-normal' | 'wakil', { label: string; badge: string; description: string }>
  }
  markdown: {
    draftBadge: string
    editInCanvas: string
    copy: string
    copied: string
    downloadTxt: string
    draftDisclaimer: string
    defaultDraftTitle: string
  }
  ask: {
    headerTitle: string
    caseFile: string
    emptyChip: string
    noCaseTitle: string
    noCaseDesc: string
    howItWorks: string
    steps: { num: string; title: string; sub: string }[]
    storedLocallyTitle: string
    storedLocallyDesc: string
    greetingIdle: string
    greetingListening: string
    subhead: string
    composerPlaceholder: string
    askAriaLabel: string
    attachFile: string
    startDraft: string
    dictatePrompt: string
    stopDictation: string
    attachmentHint: string
    voiceBtn: string
    voiceBtnTitle: string
    transcribingNote: string
    listeningNote: string
    footerDisclaimer: string
    starters: { label: string; prompt: string }[]
  }
  chat: {
    headerTitle: string
    caseFileTab: string
    draftCanvasTab: string
    noDraftTitle: string
    noDraftDesc: string
    askToDraftBtn: string
    copy: string
    copied: string
    downloadTxt: string
    caseFileHeading: string
    matterLabel: string
    briefReadiness: string
    limitationLabel: string
    nextStepLabel: string
    forumLabel: string
    documentsHeading: string
    addDocument: string
    docsHint: string
    counselTitle: string
    counselDesc: string
    browseAdvocates: string
    lawyerRequestRoutedTitle: string
    lawyerRequestReceivedTitle: string
    thinkingLabel: string
    streamingLabel: string
    composerPlaceholder: string
    stopGenerating: string
    sendLabel: string
    scrollToBottom: string
    actions: {
      copy: string
      copied: string
      listen: string
      stopListen: string
      regenerate: string
      helpful: string
      notHelpful: string
      feedbackSaved: string
    }
    footerDisclaimer: string
    checklist: {
      described: string
      cityIdentified: string
      amountNoted: string
      readableDocAttached: string
      supportingDocAttached: string
    }
  }
  profile: {
    eyebrow: string
    headlineTop: string
    headlineAccent: string
    subhead: string
    disclaimer: string
    cardStep: string
    cardTitle: string
    cardSub: string
    displayNameLabel: string
    displayNamePlaceholder: string
    cityLabel: string
    languageLabel: string
    englishOption: string
    tamilOption: string
    purposeLabel: string
    purposeOptions: { value: string; label: string }[]
    submitBtn: string
    backToSignup: string
    storedInBrowser: string
    continueAsGuest: string
  }
  landing: {
    eyebrow: string
    heroTop: string
    heroItalic: string
    heroLead: string
    askBtn: string
    seeHowBtn: string
    demoEyebrow: string
    demoTitleTop: string
    demoTitleItalic: string
    demoSub: string
    openWorkspaceBtn: string
    statusStreaming: string
    statusLive: string
    statusOffline: string
    statusPreset: string
    inputPlaceholder: string
    askBtnShort: string
    continueBtn: string
    englishLabel: string
    tamilLabel: string
    disclaimer: string
  }
}

const ENGLISH_TRANSLATIONS: AppTranslations = {
  mode: 'English',
  shell: {
    skipToContent: 'Skip to content',
    closeMenu: 'Close navigation menu',
    openMenu: 'Open chats menu',
    back: 'Back',
    newChat: 'New chat',
    searchLaw: 'Search law',
    adminDashboard: 'Admin dashboard',
    searchChatsPlaceholder: 'Search chats…',
    clearSearch: 'Clear search',
    openPaletteTooltip: 'Open command palette (⌘K)',
    today: 'Today',
    previous: 'Previous',
    noMatchingChats: 'No matching chats.',
    guestWorkspace: 'Guest workspace',
    savedInBrowser: 'Saved in this browser',
    signIn: 'Sign in',
    signOut: 'Sign out',
    deleteBtn: 'Delete',
    cancelBtn: 'Cancel',
    renameChat: 'Rename chat',
    deleteChat: 'Delete chat',
    chatDeletedToast: 'Chat deleted',
    languageTooltipPrefix: 'Language: English (Switch to Tamil)',
    languageBadge: 'EN · தமிழ்',
    languageToggleAria: 'Response language: English. Click to switch to Tamil.',
    languageSwitchedToast: 'Language switched to English',
    copyLinkTooltip: 'Copy case link',
    copiedLinkToast: 'Copied link to clipboard',
    clipboardUnavailableToast: 'Clipboard unavailable',
    copyFailedToast: 'Copy failed',
    togglePanelTooltip: 'Toggle Case File & Draft Canvas',
  },
  command: {
    dialogLabel: 'Vakeelapp Command Menu',
    searchPlaceholder: 'Search cases, Indian legal topics, or actions…',
    empty: 'No matching legal commands or cases found.',
    groupWorkspace: 'Workspace & Navigation',
    newChat: 'Start a new legal chat',
    switchLang: 'Switch response language (currently English)',
    goHome: 'Go to homepage',
    groupStarters: 'Instant Indian Legal Starters',
    starterRent: 'Draft ₹80,000 rent deposit demand notice',
    starterRentPrompt:
      'Draft a 15-day formal demand notice to my landlord for my ₹80,000 security deposit.',
    starterSalary: 'Unpaid salary & Labour Commissioner steps',
    starterSalaryPrompt:
      'My employer withheld 2 months full-and-final salary after my resignation. What are my steps?',
    starterChallan: 'Contest an e-challan in Virtual Court',
    starterChallanPrompt:
      'I received a traffic e-challan I want to contest in Virtual Traffic Court or Lok Adalat.',
    groupCases: 'Your Cases',
    langSwitchedToast: 'Language switched to English',
  },
  voice: {
    dialogAria: 'Wakil Voice Assistant',
    brandTitle: 'Wakil Voice',
    chooseVoiceAria: 'Choose Wakil voice',
    langBtnLabel: 'English',
    handsFreeLabel: 'Hands-free',
    handsFreeOn: 'Hands-free on',
    handsFreeOff: 'Manual tap',
    micGatedBadge: 'Mic paused while speaking',
    bargeInArmed: 'Interruption ready — just start talking',
    statusIdle: 'Start talking',
    statusListening: 'Listening… speak naturally',
    statusListeningManual: 'Listening… tap send when done',
    statusThinking: 'Reviewing Indian law…',
    statusSpeaking: 'Wakil is speaking…',
    listenAgain: 'Listen again',
    sendNow: 'Send now',
    stopSpeaking: 'Interrupt & talk',
    tapToTalk: 'Tap to talk',
    muteAria: 'Mute voice replies',
    unmuteAria: 'Unmute voice replies',
    closeAria: 'Close voice assistant',
    recentContext: 'Recent thread context',
    typedPlaceholder: 'Or type your legal question…',
    typedSendAria: 'Send typed question',
    noSpeechCaptured: 'No speech was detected. Speak clearly or type below.',
    unableToReach: 'Could not reach Wakil right now. Please try again.',
    autoplayBlocked: 'Audio playback was paused by browser autoplay. Tap "Listen again" below.',
    playbackFailed: 'Voice audio could not play right now. Check speakers or tap Listen again.',
  },
  wakilMode: {
    switchAriaLabel: 'Switch Wakil mode',
    switchedToastPrefix: 'Switched to',
    offlinePreview: 'Offline preview',
    samplePreview: 'Sample preview',
    scopeGuardLabel: 'Indian law scope',
    modes: {
      'wakil-pro': {
        label: 'Wakil Pro mode',
        badge: 'Pro',
        description: 'Detailed case briefs, notices and document drafting',
      },
      'wakil-normal': {
        label: 'Wakil normal',
        badge: 'Normal',
        description: 'Balanced Indian law guidance with statutory references',
      },
      wakil: {
        label: 'Wakil',
        badge: 'Quick',
        description: 'Short, quick answers for everyday questions',
      },
    },
  },
  markdown: {
    draftBadge: 'DRAFT',
    editInCanvas: 'Edit in Canvas',
    copy: 'Copy',
    copied: 'Copied',
    downloadTxt: 'Download .txt',
    draftDisclaimer:
      'Template draft for preparation — verify names, dates, and statutory citations before sending.',
    defaultDraftTitle: 'Legal Draft Document',
  },
  ask: {
    headerTitle: 'Wakil',
    caseFile: 'CASE FILE',
    emptyChip: 'EMPTY',
    noCaseTitle: 'No case open yet',
    noCaseDesc:
      'Ask in plain language — get Indian legal information, statutory references, or ask Wakil to draft a notice when you need one.',
    howItWorks: 'HOW IT WORKS',
    steps: [
      {
        num: '01',
        title: 'Chat naturally',
        sub: 'Explain what happened in English or Tamil (தமிழ்).',
      },
      {
        num: '02',
        title: 'Draft only when asked',
        sub: 'Ask for a notice, RTI, or reply to open Draft Canvas.',
      },
      {
        num: '03',
        title: 'Apply when you need counsel',
        sub: 'Type “apply” in chat. Our team reviews the case and routes a lawyer privately.',
      },
    ],
    storedLocallyTitle: 'Stored locally by default',
    storedLocallyDesc:
      'Your case threads stay in this browser. Prompts and text snippets are sent over HTTPS to generate Wakil replies.',
    greetingIdle: 'What would you like to sort out?',
    greetingListening: 'Listening…',
    subhead:
      'Plain-language Indian law, document review, and notice drafting in English or Tamil.',
    composerPlaceholder:
      'Describe your legal situation, paste a notice, or ask Wakil to draft a letter…',
    askAriaLabel: 'Ask a legal question',
    attachFile: 'Attach .txt / .md / .csv or file',
    startDraft: 'Start a document draft',
    dictatePrompt: 'Dictate prompt via mic',
    stopDictation: 'Stop dictation',
    attachmentHint: '.txt / .md / .csv read in full; paste PDF or image clauses in chat.',
    voiceBtn: 'Voice',
    voiceBtnTitle: 'Speak with Wakil hands-free voice agent',
    transcribingNote: 'Transcribing speech with Wakil Voice…',
    listeningNote: 'Listening… tap the mic icon again when finished speaking',
    footerDisclaimer:
      'Legal information, not formal legal advice · Chats saved locally in this browser',
    starters: [
      {
        label: 'Rent deposit',
        prompt:
          'Draft a formal legal demand notice to my Mumbai landlord for returning my ₹80,000 security deposit within 15 days.',
      },
      {
        label: 'e-Challan',
        prompt:
          'I was stopped by Bengaluru traffic police and issued an e-challan I want to contest — what are my options?',
      },
      {
        label: 'Unpaid salary',
        prompt:
          'My employer has not paid two months salary after my resignation in Delhi — what legal steps work fastest?',
      },
      {
        label: 'Refund draft',
        prompt:
          'Draft a consumer complaint letter against an e-commerce seller refusing refund for a defective laptop.',
      },
    ],
  },
  chat: {
    headerTitle: 'Legal Workspace',
    caseFileTab: 'Case File',
    draftCanvasTab: 'Draft Canvas',
    noDraftTitle: 'No draft opened yet',
    noDraftDesc:
      'Ask Wakil in chat to draft a legal notice, RTI, or reply—then click Edit in Canvas to refine and download it as a .txt file.',
    askToDraftBtn: 'Ask Wakil to draft one →',
    copy: 'Copy',
    copied: 'Copied',
    downloadTxt: 'Download .txt',
    caseFileHeading: 'CASE FILE',
    matterLabel: 'MATTER',
    briefReadiness: 'BRIEF READINESS',
    limitationLabel: 'Limitation',
    nextStepLabel: 'Next step',
    forumLabel: 'Forum',
    documentsHeading: 'DOCUMENTS',
    addDocument: 'Add document',
    docsHint: 'Sample files shown; upload .txt, .md, or .csv for full text review.',
    counselTitle: 'Want to speak with counsel?',
    counselDesc: 'Preview sample advocate profiles. Nothing is shared until you confirm.',
    browseAdvocates: 'Browse advocate directory',
    lawyerRequestRoutedTitle: 'An advocate has been routed to this case',
    lawyerRequestReceivedTitle: 'Advocate request received',
    thinkingLabel: 'Reviewing Indian statutes…',
    streamingLabel: 'Drafting response…',
    composerPlaceholder: 'Ask a follow-up legal question or request a notice draft…',
    stopGenerating: 'Stop generating',
    sendLabel: 'Send message',
    scrollToBottom: 'Jump to latest',
    actions: {
      copy: 'Copy',
      copied: 'Copied',
      listen: 'Listen',
      stopListen: 'Stop',
      regenerate: 'Regenerate',
      helpful: 'Helpful',
      notHelpful: 'Needs work',
      feedbackSaved: 'Feedback noted',
    },
    footerDisclaimer:
      'Indian law information only, not formal legal advice · Verify statutory citations before filing',
    checklist: {
      described: 'Core situation described in plain language',
      cityIdentified: 'City / jurisdiction identified',
      amountNoted: 'Disputed amount or key claim noted',
      readableDocAttached: 'Text record attached & read into brief',
      supportingDocAttached: 'Supporting notice, agreement, or text pasted',
    },
  },
  profile: {
    eyebrow: 'LEGAL CLARITY. BEFORE THE COURTROOM.',
    headlineTop: 'A little context.',
    headlineAccent: 'A clearer starting point.',
    subhead:
      'Optional local preferences for how Wakil addresses you and which city or language to default to. Stored only in this browser.',
    disclaimer: 'Scoped to Indian law · Legal information, not formal legal advice.',
    cardStep: '02 / LOCAL PROFILE (OPTIONAL)',
    cardTitle: 'Make it yours.',
    cardSub: 'A few details to personalize your local workspace.',
    displayNameLabel: 'Display name',
    displayNamePlaceholder: 'Your first name (or leave blank for Guest)',
    cityLabel: 'City',
    languageLabel: 'Preferred language',
    englishOption: 'English',
    tamilOption: 'தமிழ் (Tamil)',
    purposeLabel: 'I’m here to',
    purposeOptions: [
      { value: 'Understand my rights', label: 'Understand my rights' },
      { value: 'Know my next step', label: 'Know my next step' },
      { value: 'Prepare documents', label: 'Prepare documents' },
      { value: 'Find a lawyer', label: 'I need a lawyer' },
    ],
    submitBtn: 'Save & open Wakil workspace →',
    backToSignup: '← Back to account options',
    storedInBrowser: 'Stored in this browser',
    continueAsGuest: 'Continue as guest →',
  },
  landing: {
    eyebrow: 'INDIAN LAW · ENGLISH · தமிழ்',
    heroTop: 'Legal clarity.',
    heroItalic: 'Before the courtroom.',
    heroLead:
      'Ask an Indian legal question on rent deposits, traffic challans, salary, or notices in English or Tamil. Get structured statutes and clear next steps.',
    askBtn: 'Ask Vakeel AI',
    seeHowBtn: 'See how it works',
    demoEyebrow: 'INTERACTIVE PRODUCT DEMO',
    demoTitleTop: 'See how Wakil structures',
    demoTitleItalic: 'your legal problem.',
    demoSub:
      'Try a scenario below or enter your own Indian legal question. Continue straight into the workspace without signing up.',
    openWorkspaceBtn: 'Open full workspace',
    statusStreaming: 'Checking Wakil…',
    statusLive: 'Live Wakil AI',
    statusOffline: 'Offline preview',
    statusPreset: 'Interactive sample preview',
    inputPlaceholder: 'Ask your own Indian legal question…',
    askBtnShort: 'Ask Wakil',
    continueBtn: 'Continue in full workspace',
    englishLabel: 'English',
    tamilLabel: 'தமிழ்',
    disclaimer: 'Scoped to Indian law · Legal information, not formal legal advice',
  },
}

const TAMIL_TRANSLATIONS: AppTranslations = {
  mode: 'Tamil',
  shell: {
    skipToContent: 'முதன்மை பகுதிக்குச் செல்லவும்',
    closeMenu: 'பட்டியலை மூடு',
    openMenu: 'வழக்குகள் பட்டியலைத் திற',
    back: 'பின்செல்',
    newChat: 'புதிய உரையாடல்',
    searchLaw: 'சட்டங்களைத் தேடு',
    adminDashboard: 'நிர்வாகப் பலகை',
    searchChatsPlaceholder: 'உரையாடல்களைத் தேடு…',
    clearSearch: 'தேடலை அழி',
    openPaletteTooltip: 'கட்டளைப் பட்டியலைத் திற (⌘K)',
    today: 'இன்று',
    previous: 'முந்தையவை',
    noMatchingChats: 'பொருந்தும் உரையாடல்கள் இல்லை.',
    guestWorkspace: 'விருந்தினர் பணியிடம்',
    savedInBrowser: 'இந்த உலாவியில் சேமிக்கப்பட்டது',
    signIn: 'உள்நுழைக',
    signOut: 'வெளியேறு',
    deleteBtn: 'நீக்கு',
    cancelBtn: 'ரத்து',
    renameChat: 'பெயர் மாற்று',
    deleteChat: 'உரையாடலை நீக்கு',
    chatDeletedToast: 'உரையாடல் நீக்கப்பட்டது',
    languageTooltipPrefix: 'மொழி: தமிழ் (English-க்கு மாற்றவும்)',
    languageBadge: 'தமிழ் · EN',
    languageToggleAria: 'பதில் மொழி: தமிழ். ஆங்கிலத்திற்கு மாற்ற அழுத்தவும்.',
    languageSwitchedToast: 'மொழி தமிழாக மாற்றப்பட்டது',
    copyLinkTooltip: 'வழக்கு இணைப்பை நகலெடு',
    copiedLinkToast: 'இணைப்பு நகலெடுக்கப்பட்டது',
    clipboardUnavailableToast: 'கிளிப்போர்டு வசதி இல்லை',
    copyFailedToast: 'நகலெடுக்க முடியவில்லை',
    togglePanelTooltip: 'வழக்குக் கோப்பு & வரைவு பலகையை மாற்று',
  },
  command: {
    dialogLabel: 'வக்கீல்ஆப் கட்டளைப் பட்டியல்',
    searchPlaceholder: 'வழக்குகள், இந்திய சட்டத் தலைப்புகள் அல்லது செயல்களைத் தேடு…',
    empty: 'பொருந்தும் சட்டக் கட்டளைகள் இல்லை.',
    groupWorkspace: 'பணியிடம் & வழிசெலுத்தல்',
    newChat: 'புதிய சட்ட உரையாடலைத் தொடங்கு',
    switchLang: 'மொழியை மாற்று (தற்போது தமிழ்)',
    goHome: 'முகப்புப் பக்கத்திற்குச் செல்',
    groupStarters: 'உடனடி இந்திய சட்ட மாதிரிகள்',
    starterRent: '₹80,000 வாடகை முன்பணம் கோரிக்கை அறிவிப்பு வரைவு',
    starterRentPrompt:
      'என் ₹80,000 வாடகை பாதுகாப்பு முன்பணத்தை 15 நாட்களுக்குள் திருப்பித் தர வீட்டு உரிமையாளருக்கு சட்ட அறிவிப்பு வரைவு தயாரிக்கவும்.',
    starterSalary: 'நிலுவை சம்பளம் & தொழிலாளர் ஆணையர் படிகள்',
    starterSalaryPrompt:
      'நான் ராஜினாமா செய்த பிறகும் 2 மாத சம்பளத்தை நிறுவனம் நிறுத்தி வைத்துள்ளது. அடுத்த சட்ட படிகள் என்ன?',
    starterChallan: 'மெய்நிகர் நீதிமன்றத்தில் போக்குவரத்து இ-சலான் எதிர்ப்பு',
    starterChallanPrompt:
      'எனக்கு வந்த போக்குவரத்து இ-சலானை Virtual Traffic Court அல்லது Lok Adalat-இல் எவ்வாறு எதிர்ப்பது?',
    groupCases: 'உங்கள் வழக்குகள்',
    langSwitchedToast: 'மொழி தமிழாக மாற்றப்பட்டது',
  },
  voice: {
    dialogAria: 'வக்கீல் குரல் உதவியாளர்',
    brandTitle: 'வக்கீல் குரல்',
    chooseVoiceAria: 'வக்கீல் குரலைத் தேர்ந்தெடு',
    langBtnLabel: 'தமிழ்',
    handsFreeLabel: 'தானியங்கி பேச்சு',
    handsFreeOn: 'தானியங்கி இயக்கம்',
    handsFreeOff: 'கைமுறை தட்டல்',
    micGatedBadge: 'பேசும்போது மைக் நிறுத்தப்பட்டது',
    bargeInArmed: 'குறுக்கிட தயார் — பேசத் தொடங்குங்கள்',
    statusIdle: 'பேசத் தொடங்குங்கள்',
    statusListening: 'கவனிக்கிறது… இயல்பாகப் பேசுங்கள்',
    statusListeningManual: 'கவனிக்கிறது… முடிந்ததும் அனுப்பவும்',
    statusThinking: 'இந்திய சட்டங்களை ஆராய்கிறது…',
    statusSpeaking: 'வக்கீல் பேசுகிறார்…',
    listenAgain: 'மீண்டும் கேள்',
    sendNow: 'இப்போது அனுப்பு',
    stopSpeaking: 'குறுக்கிட்டு பேசு',
    tapToTalk: 'பேச தட்டவும்',
    muteAria: 'குரல் பதில்களை நிறுத்து',
    unmuteAria: 'குரல் பதில்களை இயக்கு',
    closeAria: 'குரல் உதவியாளரை மூடு',
    recentContext: 'சமீபத்திய உரையாடல்',
    typedPlaceholder: 'அல்லது சட்டக் கேள்வியை தட்டச்சு செய்க…',
    typedSendAria: 'தட்டச்சு செய்த கேள்வியை அனுப்பு',
    noSpeechCaptured: 'பேச்சு பதிவாகவில்லை. தெளிவாகப் பேசவும் அல்லது கீழே தட்டச்சு செய்யவும்.',
    unableToReach: 'தற்போது வக்கீலைத் தொடர்புகொள்ள முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
    autoplayBlocked: 'உலாவி தானியங்கி ஒலியைத் தடுத்தது. "மீண்டும் கேள்" என்பதைத் தட்டவும்.',
    playbackFailed: 'குரல் ஒலியை இயக்க முடியவில்லை. ஒலிப்பானைச் சரிபார்க்கவும்.',
  },
  wakilMode: {
    switchAriaLabel: 'வக்கீல் பயன்முறையை மாற்று',
    switchedToastPrefix: 'மாற்றப்பட்டது:',
    offlinePreview: 'ஆஃப்லைன் முன்னோட்டம்',
    samplePreview: 'மாதிரி முன்னோட்டம்',
    scopeGuardLabel: 'இந்திய சட்ட வரம்பு',
    modes: {
      'wakil-pro': {
        label: 'Wakil Pro',
        badge: 'Pro',
        description: 'விரிவான வழக்குக் குறிப்புகள், அறிவிப்புகள் மற்றும் ஆவண வரைவு',
      },
      'wakil-normal': {
        label: 'Wakil Normal',
        badge: 'Normal',
        description: 'சட்டப் பிரிவுகளுடன் சமநிலையான இந்திய சட்ட வழிகாட்டல்',
      },
      wakil: {
        label: 'Wakil',
        badge: 'விரைவு',
        description: 'தினசரி சட்டக் கேள்விகளுக்கு சுருக்கமான, விரைவான பதில்கள்',
      },
    },
  },
  markdown: {
    draftBadge: 'வரைவு',
    editInCanvas: 'பலகையில் திருத்து',
    copy: 'நகலெடு',
    copied: 'நகலெடுக்கப்பட்டது',
    downloadTxt: '.txt பதிவிறக்கு',
    draftDisclaimer:
      'தயாரிப்பிற்கான மாதிரி வரைவு — அனுப்புவதற்கு முன் பெயர், தேதி மற்றும் சட்டப் பிரிவுகளைச் சரிபார்க்கவும்.',
    defaultDraftTitle: 'சட்ட வரைவு ஆவணம்',
  },
  ask: {
    headerTitle: 'வக்கீல்',
    caseFile: 'வழக்குக் கோப்பு',
    emptyChip: 'காலியாக உள்ளது',
    noCaseTitle: 'இன்னும் வழக்கு எதுவும் திறக்கப்படவில்லை',
    noCaseDesc:
      'எளிய தமிழிலோ ஆங்கிலத்திலோ கேளுங்கள் — இந்திய சட்டத் தகவல்கள், சட்டப் பிரிவுகள் மற்றும் தேவையானால் அறிவிப்பு வரைவைப் பெறுங்கள்.',
    howItWorks: 'எப்படி செயல்படுகிறது',
    steps: [
      {
        num: '01',
        title: 'இயல்பாகப் பேசுங்கள்',
        sub: 'நடந்ததை தமிழ் அல்லது ஆங்கிலத்தில் விளக்குங்கள்.',
      },
      {
        num: '02',
        title: 'கேட்டால் மட்டும் வரைவு',
        sub: 'சட்ட அறிவிப்பு, RTI அல்லது பதில் கடிதம் கேட்டால் வரைவு பலகை திறக்கும்.',
      },
      {
        num: '03',
        title: 'வழக்கறிஞர் தேவைப்பட்டால்',
        sub: 'உரையாடலில் “apply” என தட்டச்சு செய்யுங்கள். எங்கள் குழு வழக்கை மதிப்பாய்வு செய்து வழக்கறிஞரை இணைக்கும்.',
      },
    ],
    storedLocallyTitle: 'உங்கள் உலாவியில் பாதுகாப்பாக சேமிக்கப்படும்',
    storedLocallyDesc:
      'உங்கள் வழக்கு உரையாடல்கள் இந்த உலாவியில் இருக்கும். பதில் உருவாக்க கேள்விகள் மட்டும் HTTPS வழியாக அனுப்பப்படும்.',
    greetingIdle: 'எந்த சட்டப் பிரச்சினையைத் தீர்க்க வேண்டும்?',
    greetingListening: 'கவனிக்கிறது…',
    subhead:
      'தமிழ் மற்றும் ஆங்கிலத்தில் எளிய இந்திய சட்ட வழிகாட்டல், ஆவண ஆய்வு மற்றும் அறிவிப்பு வரைவு.',
    composerPlaceholder:
      'உங்கள் சட்டச் சூழ்நிலையை விவரிக்கவும், அறிவிப்பை ஒட்டவும், அல்லது கடிதம் வரையக் கேட்கவும்…',
    askAriaLabel: 'சட்டக் கேள்வி கேட்கவும்',
    attachFile: '.txt / .md / .csv கோப்பை இணைக்கவும்',
    startDraft: 'ஆவண வரைவைத் தொடங்கு',
    dictatePrompt: 'மைக் மூலம் பேசித் தட்டச்சு செய்',
    stopDictation: 'பேச்சை நிறுத்து',
    attachmentHint: '.txt / .md / .csv முழுமையாகப் படிக்கப்படும்; PDF/பட உரைகளை இங்கே ஒட்டவும்.',
    voiceBtn: 'குரல்',
    voiceBtnTitle: 'வக்கீல் குரல் முறையில் பேசவும்',
    transcribingNote: 'வக்கீல் குரல் உரையாக மாற்றுகிறது…',
    listeningNote: 'கவனிக்கிறது… பேசி முடித்ததும் மைக் பொத்தானை அழுத்தவும்',
    footerDisclaimer:
      'இது சட்டத் தகவல் மட்டுமே, முறையான சட்ட ஆலோசனை அல்ல · உரையாடல்கள் இந்த உலாவியில் சேமிக்கப்படும்',
    starters: [
      {
        label: 'வாடகை முன்பணம்',
        prompt:
          'என் ₹80,000 வாடகை பாதுகாப்பு முன்பணத்தை 15 நாட்களுக்குள் திருப்பித் தர வீட்டு உரிமையாளருக்கு சட்ட அறிவிப்பு வரைவு தயாரிக்கவும்.',
      },
      {
        label: 'இ-சலான்',
        prompt:
          'போக்குவரத்து காவல்துறை எனக்கு இ-சலான் வழங்கியுள்ளது, அதை நீதிமன்றத்தில் எதிர்க்க எனக்கு என்ன வழிகள் உள்ளன?',
      },
      {
        label: 'நிலுவை சம்பளம்',
        prompt:
          'நான் ராஜினாமா செய்து அறிவிப்பு காலத்தை முடித்த பிறகும் நிறுவனம் 2 மாத சம்பளத்தை தரவில்லை — விரைவான சட்ட வழி என்ன?',
      },
      {
        label: 'பொருள் திரும்பப் பெறல்',
        prompt:
          'பழுதான மடிக்கணினிக்கு பணத்தைத் திருப்பித் தர மறுக்கும் ஆன்லைன் விற்பனையாளர் மீது நுகர்வோர் புகார் கடிதம் வரையவும்.',
      },
    ],
  },
  chat: {
    headerTitle: 'சட்டப் பணியிடம்',
    caseFileTab: 'வழக்குக் கோப்பு',
    draftCanvasTab: 'வரைவு பலகை',
    noDraftTitle: 'இன்னும் வரைவு எதுவும் திறக்கப்படவில்லை',
    noDraftDesc:
      'சட்ட அறிவிப்பு, RTI அல்லது பதில் வரையச் சொல்லுங்கள் — பின்னர் "பலகையில் திருத்து" மூலம் மாற்றங்கள் செய்து .txt கோப்பாக பதிவிறக்கலாம்.',
    askToDraftBtn: 'வக்கீலிடம் வரைவு கேட்கவும் →',
    copy: 'நகலெடு',
    copied: 'நகலெடுக்கப்பட்டது',
    downloadTxt: '.txt பதிவிறக்கு',
    caseFileHeading: 'வழக்குக் கோப்பு',
    matterLabel: 'விஷயம்',
    briefReadiness: 'வழக்குத் தயார் நிலை',
    limitationLabel: 'கால வரம்பு',
    nextStepLabel: 'அடுத்த படி',
    forumLabel: 'மன்றம் / நீதிமன்றம்',
    documentsHeading: 'ஆவணங்கள்',
    addDocument: 'ஆவணம் சேர்',
    docsHint: 'முழு உரை ஆய்வுக்கு .txt, .md, அல்லது .csv கோப்புகளைப் பதிவேற்றவும்.',
    counselTitle: 'வழக்கறிஞரிடம் பேச வேண்டுமா?',
    counselDesc: 'மாதிரி வழக்கறிஞர் சுயவிவரங்களைப் பார்க்கவும். உங்கள் அனுமதியின்றி எதுவும் பகிரப்படாது.',
    browseAdvocates: 'வழக்கறிஞர் பட்டியலைப் பார்',
    lawyerRequestRoutedTitle: 'இந்த வழக்கிற்கு வழக்கறிஞர் ஒதுக்கப்பட்டுள்ளார்',
    lawyerRequestReceivedTitle: 'வழக்கறிஞர் கோரிக்கை பெறப்பட்டது',
    thinkingLabel: 'இந்திய சட்டங்களை ஆராய்கிறது…',
    streamingLabel: 'பதில் தயாராகிறது…',
    composerPlaceholder: 'தொடர் சட்டக் கேள்வியைக் கேளுங்கள் அல்லது அறிவிப்பு வரைவு கேளுங்கள்…',
    stopGenerating: 'நிறுத்து',
    sendLabel: 'செய்தி அனுப்பு',
    scrollToBottom: 'கீழே செல்',
    actions: {
      copy: 'நகலெடு',
      copied: 'நகலெடுக்கப்பட்டது',
      listen: 'கேள்',
      stopListen: 'நிறுத்து',
      regenerate: 'மீண்டும் உருவாக்கு',
      helpful: 'பயனுள்ளது',
      notHelpful: 'மேம்படுத்தலாம்',
      feedbackSaved: 'கருத்து பதிவு செய்யப்பட்டது',
    },
    footerDisclaimer:
      'இந்திய சட்டத் தகவல் மட்டுமே, முறையான சட்ட ஆலோசனை அல்ல · தாக்கல் செய்வதற்கு முன் சட்டப் பிரிவுகளைச் சரிபார்க்கவும்',
    checklist: {
      described: 'பிரச்சினை எளிய மொழியில் விவரிக்கப்பட்டது',
      cityIdentified: 'நகரம் / அதிகார எல்லை குறிப்பிடப்பட்டது',
      amountNoted: 'தொகை அல்லது முக்கிய கோரிக்கை பதிவானது',
      readableDocAttached: 'உரை ஆவணம் இணைக்கப்பட்டு படிக்கப்பட்டது',
      supportingDocAttached: 'ஆதார ஒப்பந்தம் அல்லது அறிவிப்பு இணைக்கப்பட்டது',
    },
  },
  profile: {
    eyebrow: 'சட்டத் தெளிவு. நீதிமன்றத்திற்கு முன்.',
    headlineTop: 'சிறிய அறிமுகம்.',
    headlineAccent: 'தெளிவான தொடக்கம்.',
    subhead:
      'உங்கள் பெயர், நகரம் மற்றும் விருப்ப மொழிக்கான உள்ளூர் அமைப்புகள். இந்த உலாவியில் மட்டுமே சேமிக்கப்படும்.',
    disclaimer: 'இந்திய சட்டத்திற்கு உட்பட்டது · சட்டத் தகவல் மட்டுமே, ஆலோசனை அல்ல.',
    cardStep: '02 / உள்ளூர் சுயவிவரம் (விருப்பம்)',
    cardTitle: 'உங்களுக்கேற்ப அமைக்கவும்.',
    cardSub: 'உங்கள் பணியிடத்தைத் தனிப்பயனாக்க சில விவரங்கள்.',
    displayNameLabel: 'பெயர்',
    displayNamePlaceholder: 'உங்கள் முதல் பெயர் (அல்லது காலியாக விடவும்)',
    cityLabel: 'நகரம்',
    languageLabel: 'விருப்ப மொழி',
    englishOption: 'English (ஆங்கிலம்)',
    tamilOption: 'தமிழ் (Tamil)',
    purposeLabel: 'நான் வந்த காரணம்',
    purposeOptions: [
      { value: 'Understand my rights', label: 'என் உரிமைகளை அறிய' },
      { value: 'Know my next step', label: 'அடுத்த சட்ட படியை அறிய' },
      { value: 'Prepare documents', label: 'ஆவணங்கள் தயாரிக்க' },
      { value: 'Find a lawyer', label: 'வழக்கறிஞர் தேவை' },
    ],
    submitBtn: 'சேமித்து பணியிடத்தைத் திற →',
    backToSignup: '← கணக்கு விருப்பங்களுக்குத் திரும்பு',
    storedInBrowser: 'இந்த உலாவியில் சேமிக்கப்பட்டது',
    continueAsGuest: 'விருந்தினராகத் தொடர் →',
  },
  landing: {
    eyebrow: 'இந்திய சட்டம் · ENGLISH · தமிழ்',
    heroTop: 'சட்டத் தெளிவு.',
    heroItalic: 'நீதிமன்றத்திற்கு முன்.',
    heroLead:
      'வாடகை முன்பணம், போக்குவரத்து சலான், சம்பள நிலுவை அல்லது சட்ட அறிவிப்புகள் குறித்து ஆங்கிலம் அல்லது தமிழில் கேளுங்கள். சட்டப் பிரிவுகளையும் அடுத்த படிகளையும் பெறுங்கள்.',
    askBtn: 'வக்கீல் AI-யிடம் கேள்',
    seeHowBtn: 'எப்படி செயல்படுகிறது',
    demoEyebrow: 'நேரடி மாதிரி',
    demoTitleTop: 'உங்கள் சட்டப் பிரச்சினையை',
    demoTitleItalic: 'வக்கீல் எப்படி ஒழுங்குபடுத்துகிறது.',
    demoSub:
      'கீழே உள்ள ஒரு சூழ்நிலையைத் தேர்ந்தெடுக்கவும் அல்லது உங்கள் சொந்த இந்திய சட்டக் கேள்வியை உள்ளிடவும்.',
    openWorkspaceBtn: 'முழு பணியிடத்தைத் திற',
    statusStreaming: 'வக்கீல் சரிபார்க்கிறது…',
    statusLive: 'நேரடி வக்கீல் AI',
    statusOffline: 'ஆஃப்லைன் முன்னோட்டம்',
    statusPreset: 'மாதிரி முன்னோட்டம்',
    inputPlaceholder: 'உங்கள் இந்திய சட்டக் கேள்வியைக் கேளுங்கள்…',
    askBtnShort: 'கேள்',
    continueBtn: 'முழு பணியிடத்தில் தொடர்',
    englishLabel: 'English',
    tamilLabel: 'தமிழ்',
    disclaimer: 'இந்திய சட்டத்திற்கு உட்பட்டது · சட்டத் தகவல் மட்டுமே',
  },
}

export function getTranslations(mode: LanguageMode): AppTranslations {
  return mode === 'Tamil' ? TAMIL_TRANSLATIONS : ENGLISH_TRANSLATIONS
}
