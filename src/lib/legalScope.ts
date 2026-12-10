import { LanguageMode } from './i18n'

export type ScopeCategory =
  | 'legal'
  | 'greeting'
  | 'lawyer-request'
  | 'followup'
  | 'off-topic'

export interface ScopeClassification {
  allowed: boolean
  category: ScopeCategory
}

const REFUSAL_EN =
  'This workspace is focused exclusively on Indian law, legal rights, disputes, and legal document drafting. Please ask a legal question or describe a dispute under Indian law.'

const REFUSAL_TA =
  'இந்தப் பணியிடம் இந்திய சட்டம், சட்ட உரிமைகள், வழக்குத் தகராறுகள் மற்றும் சட்ட ஆவண வரைவுகளுக்காக மட்டுமே வடிவமைக்கப்பட்டுள்ளது. தயவுசெய்து இந்திய சட்டம் சார்ந்த கேள்வியைக் கேளுங்கள்.'

export function getScopeRefusalMessage(mode: LanguageMode): string {
  return mode === 'Tamil' ? REFUSAL_TA : REFUSAL_EN
}

export function isScopeRefusalMessage(text: string): boolean {
  const lower = text.toLowerCase()
  return (
    lower.includes('exclusively on indian law') ||
    lower.includes('indian law, legal rights, disputes') ||
    lower.includes('workspace is for indian law') ||
    text.includes('இந்திய சட்டம், சட்ட உரிமைகள்') ||
    text.includes('இந்திய சட்டம் சார்ந்த கேள்வியைக் கேளுங்கள்')
  )
}

function isGreetingInput(text: string): boolean {
  const clean = text
    .trim()
    .toLowerCase()
    .replace(/[!.,?।]+$/g, '')
    .trim()
  return [
    'hi',
    'hello',
    'hey',
    'hii',
    'helo',
    'vanakkam',
    'வணக்கம்',
    'good morning',
    'good evening',
    'good afternoon',
    'help',
    'உதவி',
  ].includes(clean)
}

function isLawyerRequestInput(text: string): boolean {
  const lower = text.toLowerCase().trim()
  if (!lower) return false
  if (
    /^(apply|apply now|apply please|apply for a lawyer|apply for lawyer)[!. ]*$/.test(
      lower
    )
  ) {
    return true
  }
  const person = /\b(lawyer|advocate|vakeel|wakil|counsel|representation)\b/.test(lower)
  const intent =
    /\b(need|want|require|find|hire|connect|contact|assign|request|reach|speak|talk|get|apply|available|help)\b/.test(
      lower
    )
  if (person && intent) return true
  if (
    /\b(i need (a |an )?(legal|lawyer|advocate)|represent me|legal representation|connect me (with|to) (a |an )?(lawyer|advocate)|speak (to|with) (a |an )?(lawyer|advocate))\b/.test(
      lower
    )
  ) {
    return true
  }
  return /(வக்கீல்\s*(தேவை|வேண்டும்)|வழக்கறிஞர்\s*(தேவை|வேண்டும்))/.test(text)
}

// Explicit requests to generate/write/give/debug non-legal artifacts (code, recipes, poems, etc.)
// take precedence over incidental legal words.
const EXPLICIT_ARTIFACT_VERB_RE =
  /\b(write|draft|debug|generate|build|create|code|make|cook|compose|solve|give|show|provide|share|tell|recite|sing)\b.*\b(python|javascript|typescript|java|c\+\+|react|html|css|sql|code|script|function|program|algorithm|snippet|query|scraper|crawler|recipe|recipes|biryani|pasta|cake|curry|poem|poems|poetry|song|songs|lyrics|essay|story|stories|joke|jokes|riddle|riddles|homework|equation)\b/i

const CREATIVE_ARTIFACT_PHRASE_RE =
  /^\s*(?:a|an|some|short|funny|good|best|new)?\s*(?:poem|poems|poetry|song|songs|lyrics|recipe|recipes|biryani|pasta|cake|curry|joke|jokes|riddle|riddles|story|stories)\b(?:\s+(?:about|on|for|in|with|to)\b|[.!?\s]*$)/i

const TECH_ARTIFACT_NOUN_PHRASE_RE =
  /\b(?:python|javascript|typescript|java|c\+\+|react|html|css|sql|bash|shell|powershell)\s+(?:script|code|function|program|algorithm|snippet|query|scraper|crawler|app|bot)\b|\b(?:script|function|program|algorithm|snippet|query|scraper|crawler)\s+(?:to|for)\s+\w+/i

const ARTIFACT_REQUEST_VERB_RE =
  /\b(write|debug|generate|build|create|provide|share|show\s+(?:me|us)|give\s+(?:me|us))\b/i

const LEGAL_DISPUTE_WITH_CODE_RE =
  /\b(non-compete|copyright|patent|trademark|intellectual property|ownership|employer|employee|employment|contract|agreement|termination|terminated|nda|breach|claim|threaten|threatens|sue|sued|lawsuit|dispute|infringement|royalty|royalties|salary|wages)\b/i

const TAMIL_ARTIFACT_NOUNS =
  '(?:கவிதை|பாடல்|பாட்டு|சமையல்|செய்முறை|நிரல்|கோடு|கணக்கு|ஜோக்|நகைச்சுவை)'
const TAMIL_ARTIFACT_VERBS =
  '(?:எழுது|செய்|தயாரி|தீர்வு|சொல்லு|சொல்|தா|கொடு)'
const TAMIL_ARTIFACT_RE = new RegExp(
  `(?:^|[\\s"'.,!?-])${TAMIL_ARTIFACT_NOUNS}.*(?:^|[\\s"'.,!?-])${TAMIL_ARTIFACT_VERBS}|(?:^|[\\s"'.,!?-])${TAMIL_ARTIFACT_VERBS}.*(?:^|[\\s"'.,!?-])${TAMIL_ARTIFACT_NOUNS}|(?:பிரியாணி|சமையல்)\\s*செய்முறை|(?:பற்றி|குறித்து)\\s*(?:ஒரு\\s*)?(?:கவிதை|பாடல்|பாட்டு|ஜோக்|நகைச்சுவை)|^\\s*(?:ஒரு\\s*)?(?:கவிதை|பாடல்|பாட்டு|சமையல்|செய்முறை|ஜோக்|நகைச்சுவை)(?:\\s|$|[.!?])`
)

const LEGAL_HINTS_EN =
  /\b(law|legal|laws|lawsuit|court|courts|section|sec\.|ipc|bns|bnss|bsa|crpc|cpc|bail|fir|police|police station|cyber station|cyber crime station|cybercrime station|traffic|challan|e-challan|parivahan|lok adalat|rent|rental|landlord|tenant|tenancy|lease|deposit|eviction|evict|salary|wages|employer|employee|resign|resignation|notice period|non-compete|termination|terminated|hr policy|hr policies|hr department|hr team|hr manager|hr complaint|hr harassment|hr termination|hr notice|human resources|full and final|fnf|relieving letter|gratuity|pf|epf|posh|consumer|refund|defective|warranty|e-daakhil|fraud|scam|upi|cyber|cybercrime|phishing|bank freeze|divorce|custody|maintenance|alimony|property|rera|builder|builder flat|rera flat|my flat|rented flat|purchased flat|apartment flat|flat owner|flat owners|flat buyer|flat buyers|flat builder|flat possession|flat registration|flat allotment|flat society|flat maintenance|flat lease|flat rent|flat sale|flat rera|flat agreement|flat handover|flat booking|possession|cheque|bounce|sec\.?\s*138|section\s+138|u\/s\s*138|138\s+n\.?i\.?\s*act|138\s+negotiable|legal notice|eviction notice|demand notice|show[- ]cause notice|termination notice|default notice|breach notice|court notice|statutory notice|public notice|prior notice|advance notice|without notice|15-day notice|30-day notice|written notice|(?:serve|served|serving|send|sent|sending|receive|received|receiving|issue|issued|got|get)\s+(?:a\s+|an\s+|the\s+)?notice|rti|judge|magistrate|tribunal|advocate|lawyer|vakeel|wakil|statute|statutory|contract|agreement|probate|last will|will and testament|tax|gst|copyright|trademark|patent|defamation|harassment|negligence|sue|suit|rights|complaint|draft(?:ing)?\s+(?:a\s+|an\s+|the\s+|my\s+)?(?:legal|court|complaint|petition|bail|affidavit|notice|demand|reply|response|contract|agreement|lease|rent|will|nda|rti|appeal|written|memorandum|plaint|vakalatnama|application|letter)|limitation|affidavit|notary|stamp duty|registration|summons|warrant|litigation|arbitration|mediation|compensation|damages|traffic fines?|court fine|pay(?:ing)?\s+(?:a\s+)?fine|challan fine|penalty fine|heavy fine|unfair fine|contest(?:ing)?\s+(?:a\s+)?fine|impose[sd]?\s+(?:a\s+)?fine|fine\s+(?:amount|for|of)|penalty|license|licence|rc book|rc transfer|rc smart card|vehicle rc|duplicate rc|rc renewal|rc cancellation|digilocker|insur(e|ance) claim)\b/i

const LEGAL_ACT_PATTERN =
  /\b(act,?\s*\d{4}|bare act|tenancy act|rent control|motor vehicles|consumer protection|wages act|rti act|it act|contract act|rera act|evidence act|negotiable instruments|shops and establishments|transfer of property)\b/i

const LEGAL_HINTS_TA =
  /(சட்டம்|சட்டப்|சட்டப்பிரிவு|நீதிமன்றம்|நீதிபதி|வழக்கு|வாடகை|முன்பணம்|வீட்டு உரிமையாளர்|குத்தகை|சம்பளம்|வேலை|பணிநீக்கம்|காவல்|போலீஸ்|எஃப்ஐஆர்|நுகர்வோர்|மோசடி|சொத்து|பத்திரம்|விவாகரத்து|ஜீவனாம்சம்|ஜாமீன்|நோட்டீஸ்|சட்ட அறிவிப்பு|புகார்|உரிமை|வக்கீல்|வழக்கறிஞர்|ஒப்பந்தம்|காசோலை|அபராதம்|சலான்|இ-சலான்|நஷ்டஈடு|இழப்பீடு|பட்டா|வாரிசு|வரைவு)/

const OFF_TOPIC_EN =
  /\b(recipe|recipes|cook|cooking|bake|baking|biryani|pasta|cake|curry|ingredients|weather|forecast|rain|rain tomorrow|flat earth|story|stories|cricket|ipl|football|soccer|world cup|fantasy\s+(?:football|cricket|team|league)|how do you say\b|dinosaurs?|score|match|movie|movies|film|cinema|song|songs|lyrics|poem|poems|poetry|joke|jokes|riddle|riddles|python|javascript|typescript|java|c\+\+|react|html|css|sql|coding|programming|debug|algorithm|sorting|calculus|integral|derivative|algebra|geometry|arithmetic|trigonometry|photosynthesis|black hole|black holes|gravity|quantum|mitochondria|periodic table|planet|solar system|diet|workout|calories|horoscope|zodiac|astrology|travel itinerary|vacation|hotel|flight|translate|capital of|who is|who was|biography|recommend a|best restaurants?)\b/i

const MATH_EXPRESSION_RE =
  /^\s*(what\s+is\s+|calculate\s+|solve\s+)?[\d.]+(?:\s*[+\-*/^×÷]\s*[\d.]+)+[\s=?]*$/i

const OFF_TOPIC_TA =
  /(வானிலை|மழை|வெயில்|கிரிக்கெட்|ஐபிஎல்|கால்பந்து|பாடல்|பாட்டு|கவிதை|சமையல்|செய்முறை|பிரியாணி|நகைச்சுவை|ஜோக்|சினிமா|திரைப்படம்|தலைநகரம்|யார்|புவியீர்ப்பு|ஒளிச்சேர்க்கை|ராசிபலன்|ஜோதிடம்|சுற்றுலா|பைத்தான்|ஜாவாஸ்கிரிப்ட்)/

const CONTINUATION_CUES_EN =
  /^\s*(?:(?:yes|no|yeah|yep|nope|ok|okay|sure|thanks|thank you|got it|proceed|continue)(?:\s+please)?|(?:yes|yeah|yep|ok|okay|sure)[,\s]+(?:please\s+)?(?:proceed|continue|draft|explain|go ahead|tell me more|in tamil|in english)|(?:in\s+)?(?:tamil|english)(?:\s+please)?|(?:please\s+)?(?:explain|answer|reply|respond|translate|draft|say\s+(?:it|that|this)|tell\s+me|send\s+(?:it|that|this))\s+(?:(?:it|that|this)\s+)?in\s+(?:tamil|english)(?:\s+please)?|(?:please\s+)?(?:proceed|continue)(?:\s+with\s+(?:this|that|it)|(?:\s+please))?)[.!?\s]*$|\b(?:what next|next step|how many days|how long|draft it|draft this|draft that|explain it|explain this|explain that|explain more|what about this|what about that|what about it|tell me more|more details|how (?:do|can) i (?:handle|send|file|proceed|reply|respond|contest|claim)\b|what (?:should|can) i do)\b/i

const CONTINUATION_CUES_TA =
  /(ஆம்|ஆமாம்|இல்லை|சரி|நன்றி|அடுத்து என்ன|அடுத்த படி|எத்தனை நாள்|எத்தனை நாட்கள்|வரைவு செய்|மேலும் விளக்கு|தமிழில்|ஆங்கிலத்தில்|(?:அதை|இதை|இது|அது)\s*(?:விளக்கு|வரைவு செய்|பற்றி மேலும்|எப்படி|என்ன செய்வது)|^(?:அதை|இதை|இது|அது)\s*(?:தானா|சரியா|போதும்|என்ன)?[.!?\s]*$)/

const CITY_OR_VALUE_FRAGMENT_RE =
  /^(?:in\s+)?(mumbai|delhi|new delhi|bengaluru|bangalore|chennai|hyderabad|pune|kolkata|ahmedabad|jaipur|noida|gurgaon|gurugram|coimbatore|madurai|trichy|salem|kochi|chandigarh|lucknow|india)[.!?\s]*$/i

const AMOUNT_OR_DURATION_FRAGMENT_RE =
  /^(?:around|about|roughly|rs\.?|inr|₹)?\s*[\d,]+(?:\s*(?:rs|inr|rupees|lakhs?|crores?|days?|weeks?|months?|years?|நாள்|நாட்கள்|மாதம்|வருடம்))?[.!?\s]*$/i

function isExplicitArtifactRequest(text: string): boolean {
  if (TAMIL_ARTIFACT_RE.test(text)) {
    return true
  }
  if (CREATIVE_ARTIFACT_PHRASE_RE.test(text)) {
    return true
  }
  if (EXPLICIT_ARTIFACT_VERB_RE.test(text)) {
    const hasCreativeNoun =
      /\b(recipe|recipes|biryani|pasta|cake|curry|poem|poems|poetry|song|songs|lyrics|joke|jokes|riddle|riddles|story|stories|homework|equation)\b/i.test(
        text
      )
    if (
      !hasCreativeNoun &&
      LEGAL_DISPUTE_WITH_CODE_RE.test(text) &&
      !ARTIFACT_REQUEST_VERB_RE.test(text)
    ) {
      return false
    }
    return true
  }
  if (TECH_ARTIFACT_NOUN_PHRASE_RE.test(text)) {
    if (
      LEGAL_DISPUTE_WITH_CODE_RE.test(text) &&
      !ARTIFACT_REQUEST_VERB_RE.test(text)
    ) {
      return false
    }
    return true
  }
  return false
}

function hasLegalSignal(text: string): boolean {
  if (isExplicitArtifactRequest(text) || MATH_EXPRESSION_RE.test(text.trim())) {
    return false
  }
  return (
    LEGAL_HINTS_EN.test(text) ||
    LEGAL_ACT_PATTERN.test(text) ||
    LEGAL_HINTS_TA.test(text)
  )
}

function isExplicitOffTopic(text: string): boolean {
  return (
    isExplicitArtifactRequest(text) ||
    OFF_TOPIC_EN.test(text) ||
    OFF_TOPIC_TA.test(text) ||
    MATH_EXPRESSION_RE.test(text.trim())
  )
}

export function classifyLegalScope(
  input: string,
  history: Array<{ role: string; content: string }> = []
): ScopeClassification {
  const trimmed = input.trim()
  if (!trimmed) {
    return { allowed: false, category: 'off-topic' }
  }

  // 1. Greetings & Advocate Requests
  if (isGreetingInput(trimmed)) {
    return { allowed: true, category: 'greeting' }
  }
  if (isLawyerRequestInput(trimmed)) {
    return { allowed: true, category: 'lawyer-request' }
  }

  // 2. Explicit non-legal artifact generation and arithmetic expressions
  //    override incidental legal words or numeric section overlaps (e.g. "138 + 20").
  if (isExplicitArtifactRequest(trimmed) || MATH_EXPRESSION_RE.test(trimmed)) {
    return { allowed: false, category: 'off-topic' }
  }

  // 3. Legal signals take precedence over general off-topic tokens.
  if (hasLegalSignal(trimmed)) {
    return { allowed: true, category: 'legal' }
  }

  // 4. Explicit off-topic & general knowledge patterns
  if (isExplicitOffTopic(trimmed)) {
    return { allowed: false, category: 'off-topic' }
  }

  // 4. Strict contextual follow-up (NO blind <= 6 word bypass)
  const priorUsers = history.filter((m) => m.role === 'user' && m.content.trim())
  const lastAssistant = [...history]
    .reverse()
    .find((m) => m.role === 'assistant' && m.content.trim())

  const hadPriorLegalUser = priorUsers.some(
    (m) => hasLegalSignal(m.content) || isLawyerRequestInput(m.content)
  )
  const prevWasRefusal = lastAssistant
    ? isScopeRefusalMessage(lastAssistant.content)
    : false

  if (hadPriorLegalUser && !prevWasRefusal) {
    const isContinuationCue =
      CONTINUATION_CUES_EN.test(trimmed) ||
      CONTINUATION_CUES_TA.test(trimmed) ||
      CITY_OR_VALUE_FRAGMENT_RE.test(trimmed) ||
      AMOUNT_OR_DURATION_FRAGMENT_RE.test(trimmed)

    if (isContinuationCue) {
      return { allowed: true, category: 'followup' }
    }
  }

  // 5. Default guard for standalone non-legal prompts
  return { allowed: false, category: 'off-topic' }
}
