import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadTsModule } from './lib/tsLoader.mjs'

export function runLegalScopeAndI18nTests() {
  const i18n = loadTsModule('src/lib/i18n.ts')
  const legalScope = loadTsModule('src/lib/legalScope.ts')
  const chatApi = loadTsModule('src/lib/chatApi.ts')

  const results = []
  function test(name, fn) {
    fn()
    results.push(name)
  }

  // 1. Language helpers & i18n dictionary
  test('i18n supports English and Tamil only and normalizes legacy values', () => {
    assert.equal(i18n.normalizeLanguageMode('Tamil'), 'Tamil')
    assert.equal(i18n.normalizeLanguageMode('ta'), 'Tamil')
    assert.equal(i18n.normalizeLanguageMode('English'), 'English')
    assert.equal(i18n.normalizeLanguageMode('Hindi'), 'English')
    assert.equal(i18n.normalizeLanguageMode('Hinglish'), 'English')
    assert.equal(i18n.normalizeLanguageMode(undefined), 'English')

    assert.equal(i18n.getSpeechLangCode('English'), 'en-IN')
    assert.equal(i18n.getSpeechLangCode('Tamil'), 'ta-IN')
    assert.equal(i18n.getCartesiaLangCode('English'), 'en')
    assert.equal(i18n.getCartesiaLangCode('Tamil'), 'ta')

    const en = i18n.getTranslations('English')
    const ta = i18n.getTranslations('Tamil')
    assert.equal(en.mode, 'English')
    assert.equal(ta.mode, 'Tamil')
    assert.ok(ta.ask.greetingIdle.length > 0 && /[\u0B80-\u0BFF]/.test(ta.ask.greetingIdle))
    assert.ok(ta.voice.statusListening.length > 0 && /[\u0B80-\u0BFF]/.test(ta.voice.statusListening))
    assert.ok(ta.chat.actions.helpful.length > 0 && /[\u0B80-\u0BFF]/.test(ta.chat.actions.helpful))
  })

  // 2. Legal scope classification: allowed legal queries (English & Tamil)
  test('classifyLegalScope allows English and Tamil legal queries', () => {
    const allowedQueries = [
      'My landlord refused to return my ₹80,000 security deposit',
      'I received a traffic e-challan in Bengaluru I want to contest',
      'Non-compete clause for Python code in my employment contract',
      'Medical negligence claim against a private hospital',
      'என் வாடகை பாதுகாப்பு முன்பணம் ₹80,000 வீட்டு உரிமையாளர் திருப்பித் தர மறுக்கிறார்',
      'சம்பள நிலுவை தொடர்பாக தொழிலாளர் ஆணையரிடம் புகார் அளிப்பது எப்படி?',
      'Hi',
      'வணக்கம்',
      'apply',
      'I need a lawyer',
      'வக்கீல் தேவை',
    ]
    for (const q of allowedQueries) {
      const res = legalScope.classifyLegalScope(q, [])
      assert.equal(res.allowed, true, `Expected allowed=true for: ${q}, got ${JSON.stringify(res)}`)
    }
  })

  // 3. Legal scope classification: declines non-law queries (English & Tamil)
  test('classifyLegalScope declines non-law standalone queries', () => {
    const blockedQueries = [
      'Write a Python function to sort numbers',
      'Write a Python script to parse a legal contract',
      'Give me a biryani recipe',
      'What is 2 + 2?',
      'Who is Elon Musk?',
      'Explain gravity',
      'What is the weather in Chennai tomorrow?',
      'பிரியாணி செய்முறை சொல்லுங்கள்',
      'இன்றைய வானிலை என்ன?',
      'ஒரு தமிழ் கவிதை எழுது',
    ]
    for (const q of blockedQueries) {
      const res = legalScope.classifyLegalScope(q, [])
      assert.equal(res.allowed, false, `Expected allowed=false for: ${q}, got ${JSON.stringify(res)}`)
      assert.equal(res.category, 'off-topic')
    }
  })

  // 4. Strict contextual follow-up vs short non-law prompts on pre-populated legal threads
  test('classifyLegalScope blocks short non-law prompts on pre-populated legal threads', () => {
    const legalHistory = [
      { role: 'user', content: 'My landlord refused to return my ₹80,000 security deposit in Mumbai.' },
      { role: 'assistant', content: 'Under the Maharashtra Rent Control Act / Model Tenancy Act, send a 15-day written demand notice.' },
    ]

    for (const bad of ['What is 2 + 2?', 'Who is Elon Musk?', 'Explain gravity', 'Give me a biryani recipe']) {
      const res = legalScope.classifyLegalScope(bad, legalHistory)
      assert.equal(res.allowed, false, `Expected short off-topic "${bad}" blocked on legal thread`)
    }

    for (const ok of ['Yes', 'Draft it', 'Chennai', '₹80,000', 'Explain more', 'தமிழில்', 'அடுத்து என்ன']) {
      const res = legalScope.classifyLegalScope(ok, legalHistory)
      assert.equal(res.allowed, true, `Expected valid follow-up "${ok}" allowed on legal thread`)
      assert.ok(
        res.category === 'followup' || res.category === 'legal',
        `Expected followup/legal for "${ok}", got ${res.category}`
      )
    }

    const afterRefusalHistory = [
      ...legalHistory,
      { role: 'user', content: 'Write a Python function to sort numbers' },
      { role: 'assistant', content: legalScope.getScopeRefusalMessage('English') },
    ]
    assert.equal(legalScope.classifyLegalScope('Yes', afterRefusalHistory).allowed, false)
    assert.equal(legalScope.classifyLegalScope('Explain more', afterRefusalHistory).allowed, false)
  })

  // 5. buildOfflineFallback & scope refusal localization
  test('buildOfflineFallback handles legal and off-topic in English and Tamil', () => {
    const enLegal = chatApi.buildOfflineFallback('My landlord kept my security deposit', 'English', [])
    assert.ok(enLegal.includes('Model Tenancy Act') || enLegal.includes('Preserve written proof'))

    const taLegal = chatApi.buildOfflineFallback('என் வாடகை முன்பணம் திரும்ப கிடைக்கவில்லை', 'Tamil', [])
    assert.ok(/[\u0B80-\u0BFF]/.test(taLegal))
    assert.ok(!legalScope.isScopeRefusalMessage(taLegal))

    const enRefusal = chatApi.buildOfflineFallback('Give me a biryani recipe', 'English', [])
    assert.ok(legalScope.isScopeRefusalMessage(enRefusal))

    const taRefusal = chatApi.buildOfflineFallback('Give me a biryani recipe', 'Tamil', [])
    assert.ok(legalScope.isScopeRefusalMessage(taRefusal))
    assert.ok(/[\u0B80-\u0BFF]/.test(taRefusal))
  })

  return results
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const passed = runLegalScopeAndI18nTests()
  console.log(`[legal-scope] PASS (${passed.length} test groups)`)
}
