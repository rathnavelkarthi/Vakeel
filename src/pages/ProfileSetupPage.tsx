import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { BrandMark } from '../components/BrandMark'
import { PENDING_PROMPT_KEY } from '../lib/chatHelpers'
import { getTranslations, LanguageMode, normalizeLanguageMode } from '../lib/i18n'

export function ProfileSetupPage() {
  const navigate = useNavigate()
  const {
    user,
    languageMode,
    setLanguageMode,
    updateProfile,
    createCaseFromPrompt,
    sendUserMessage,
  } = useAuth()
  const [name, setName] = useState(user?.name || '')
  const [city, setCity] = useState(user?.city || 'Mumbai, Maharashtra')
  const [language, setLanguage] = useState<LanguageMode>(() =>
    normalizeLanguageMode(user?.language || languageMode)
  )
  const [purpose, setPurpose] = useState(user?.purpose || 'Understand my rights')

  useEffect(() => {
    setLanguage(normalizeLanguageMode(languageMode))
  }, [languageMode])

  const t = getTranslations(language).profile

  function goToAppOrPending() {
    try {
      const pending = sessionStorage.getItem(PENDING_PROMPT_KEY) || ''
      if (pending.trim()) {
        sessionStorage.removeItem(PENDING_PROMPT_KEY)
        const created = createCaseFromPrompt(pending.trim())
        navigate(`/app/chat/${created.id}`, { replace: true })
        void sendUserMessage(created.id, pending.trim())
        return
      }
    } catch {
      // ignore
    }
    navigate('/app')
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    updateProfile({
      name: name.trim() || 'Guest',
      city: city.trim() || 'Mumbai, Maharashtra',
      language,
      purpose,
    })
    goToAppOrPending()
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'var(--bg)',
        color: 'var(--ink)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <header
        style={{
          maxWidth: 1120,
          width: '100%',
          margin: '0 auto',
          padding: '22px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <BrandMark to="/" />
        <button
          type="button"
          onClick={goToAppOrPending}
          style={{
            background: 'none',
            border: 'none',
            fontSize: 13,
            color: 'var(--muted)',
            cursor: 'pointer',
            padding: '8px 4px',
          }}
        >
          {t.continueAsGuest}
        </button>
      </header>

      <main
        style={{
          maxWidth: 1040,
          width: '100%',
          margin: '0 auto',
          padding: '20px 24px 64px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 36,
          alignItems: 'center',
        }}
      >
        <div>
          <div
            style={{
              fontSize: 11,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: 'var(--lime)',
              marginBottom: 14,
            }}
          >
            {t.eyebrow}
          </div>
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--font-serif)',
              fontWeight: 400,
              fontSize: 'clamp(34px, 4vw, 48px)',
              lineHeight: 1.08,
            }}
          >
            {t.headlineTop}
            <br />
            <span style={{ fontStyle: 'italic', color: 'var(--lime)' }}>
              {t.headlineAccent}
            </span>
          </h1>
          <p
            style={{
              marginTop: 14,
              fontSize: 15,
              lineHeight: 1.6,
              color: 'var(--muted)',
              maxWidth: 420,
            }}
          >
            {t.subhead}
          </p>
          <p style={{ marginTop: 20, fontSize: 12, color: 'var(--muted-dim)' }}>
            {t.disclaimer}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{
            background: 'var(--surface-card)',
            border: '1px solid var(--line)',
            borderRadius: 20,
            padding: 28,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 11,
                letterSpacing: '0.12em',
                color: 'var(--lime)',
                marginBottom: 6,
              }}
            >
              {t.cardStep}
            </div>
            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--font-serif)',
                fontWeight: 400,
                fontSize: 30,
              }}
            >
              {t.cardTitle}
            </h2>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--muted)' }}>
              {t.cardSub}
            </p>
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>
              {t.displayNameLabel}
            </span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.displayNamePlaceholder}
              style={{
                height: 46,
                borderRadius: 10,
                border: '1px solid var(--line)',
                background: 'var(--bg)',
                color: 'var(--ink)',
                padding: '0 14px',
                fontSize: 14,
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>
              {t.cityLabel}
            </span>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Mumbai, Maharashtra"
              style={{
                height: 46,
                borderRadius: 10,
                border: '1px solid var(--line)',
                background: 'var(--bg)',
                color: 'var(--ink)',
                padding: '0 14px',
                fontSize: 14,
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>
              {t.languageLabel}
            </span>
            <select
              value={language}
              onChange={(e) => {
                const next = normalizeLanguageMode(e.target.value)
                setLanguage(next)
                setLanguageMode(next)
              }}
              style={{
                height: 46,
                borderRadius: 10,
                border: '1px solid var(--line)',
                background: 'var(--bg)',
                color: 'var(--ink)',
                padding: '0 12px',
                fontSize: 14,
              }}
            >
              <option value="English">{t.englishOption}</option>
              <option value="Tamil">{t.tamilOption}</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>
              {t.purposeLabel}
            </span>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              style={{
                height: 46,
                borderRadius: 10,
                border: '1px solid var(--line)',
                background: 'var(--bg)',
                color: 'var(--ink)',
                padding: '0 12px',
                fontSize: 14,
              }}
            >
              {t.purposeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            style={{
              minHeight: 48,
              borderRadius: 999,
              border: 'none',
              background: 'var(--lime)',
              color: 'var(--lime-ink)',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              marginTop: 4,
            }}
          >
            {t.submitBtn}
          </button>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 12,
              color: 'var(--muted)',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <Link to="/signup" style={{ color: 'var(--lime)' }}>
              {t.backToSignup}
            </Link>
            <span>{t.storedInBrowser}</span>
          </div>
        </form>
      </main>
    </div>
  )
}
