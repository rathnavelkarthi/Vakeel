import React, { useEffect, useId, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUp, Check, Scale, ShieldCheck, Sparkles } from 'lucide-react'
import { ADMIN_CREDENTIALS, DEMO_CREDENTIALS } from '../data/mockData'
import { useAuth } from '../lib/auth'
import { PENDING_PROMPT_KEY } from '../lib/chatHelpers'
import { BrandMark } from '../components/BrandMark'
import { AmbientBackdrop } from '../components/AmbientBackdrop'

const EASE = [0.22, 1, 0.36, 1] as const

type Mode = 'login' | 'signup' | 'recover'

function Field({
  label,
  type,
  name,
  placeholder,
  value,
  onChange,
  error,
  autoComplete,
  action,
}: {
  label: string
  type: string
  name: string
  placeholder: string
  value: string
  onChange: (v: string) => void
  error?: string
  autoComplete?: string
  action?: React.ReactNode
}) {
  const inputId = useId()
  const [focused, setFocused] = useState(false)
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword ? (visible ? 'text' : 'password') : type

  return (
    <div style={{ display: 'block', width: '100%' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 7,
        }}
      >
        <label
          htmlFor={inputId}
          style={{
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: '0.02em',
            color: 'var(--muted)',
          }}
        >
          {label}
        </label>
        {action}
      </div>
      <motion.span
        animate={error ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
        transition={
          error ? { duration: 0.4, ease: 'easeInOut' } : { duration: 0 }
        }
        style={{
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          borderRadius: 12,
          border: '1px solid ' + (error ? 'var(--coral)' : focused ? 'var(--lime)' : 'var(--line)'),
          background: focused
            ? 'rgba(215, 243, 106, 0.05)'
            : 'var(--surface-card)',
          boxShadow: focused
            ? '0 0 0 3px rgba(215,243,106,0.12)'
            : 'none',
          transition:
            'border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease',
        }}
      >
        <input
          id={inputId}
          name={name}
          type={inputType}
          value={value}
          autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          aria-label={label}
          aria-invalid={!!error}
          style={{
            flex: 1,
            minWidth: 0,
            height: 46,
            padding: '0 14px',
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: 'var(--ink)',
            fontSize: 14,
          }}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible((v) => !v)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--muted)',
              fontSize: 12,
              padding: '6px 12px',
            }}
          >
            {visible ? 'Hide' : 'Show'}
          </button>
        )}
      </motion.span>
      {error && (
        <span
          style={{
            display: 'block',
            marginTop: 5,
            fontSize: 12,
            color: 'var(--coral)',
          }}
        >
          {error}
        </span>
      )}
    </div>
  )
}

export function AuthPage({ initialMode }: { initialMode: Mode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    login,
    loginAsDemo,
    loginAsAdmin,
    signup,
    createCaseFromPrompt,
    sendUserMessage,
  } = useAuth()
  const reduced = useReducedMotion()

  const searchParams = new URLSearchParams(location.search)
  const nextParam = searchParams.get('next') || '/app'

  const [mode, setMode] = useState<Mode>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [accepted, setAccepted] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const pendingPrompt = (() => {
    try {
      return sessionStorage.getItem(PENDING_PROMPT_KEY) || ''
    } catch {
      return ''
    }
  })()

  useEffect(() => {
    setMode(initialMode)
    setErrors({})
    setStatus('')
    setSuccess(false)
  }, [initialMode])

  function switchMode(next: Mode) {
    setLoading(false)
    setSuccess(false)
    setStatus('')
    setErrors({})
    const qs = location.search || ''
    if (next === 'login') navigate(`/login${qs}`)
    else if (next === 'signup') navigate(`/signup${qs}`)
    else navigate(`/forgot-password${qs}`)
  }

  function finishPostLogin() {
    if (pendingPrompt.trim() && nextParam !== '/admin') {
      try {
        sessionStorage.removeItem(PENDING_PROMPT_KEY)
      } catch {
        // ignore
      }
      const created = createCaseFromPrompt(pendingPrompt.trim())
      navigate(`/app/chat/${created.id}`, { replace: true })
      void sendUserMessage(created.id, pendingPrompt.trim())
      return
    }
    navigate(nextParam, { replace: true })
  }

  function handleDemoQuickLogin() {
    setEmail(DEMO_CREDENTIALS.email)
    setPassword(DEMO_CREDENTIALS.password)
    setErrors({})
    setLoading(true)
    setStatus('Signing in to local demo account (Rahul A.)…')
    window.setTimeout(() => {
      loginAsDemo()
      setLoading(false)
      finishPostLogin()
    }, 240)
  }

  function handleAdminQuickLogin() {
    setEmail(ADMIN_CREDENTIALS.email)
    setPassword(ADMIN_CREDENTIALS.password)
    setErrors({})
    setLoading(true)
    setStatus('Signing in to the temporary local admin account…')
    window.setTimeout(() => {
      loginAsAdmin()
      setLoading(false)
      finishPostLogin()
    }, 240)
  }

  function handleContinueAsGuest() {
    finishPostLogin()
  }

  function submit(e?: React.FormEvent) {
    if (e) e.preventDefault()
    if (loading) return
    const err: Record<string, string> = {}
    if (!email.trim()) err.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      err.email = 'Enter a valid email address.'

    if (mode !== 'recover') {
      if (!password) err.password = 'Enter your password.'
      else if (password.length < 8) err.password = 'Use at least 8 characters.'
      if (mode === 'signup' && password !== confirm)
        err.confirm = 'Passwords do not match.'
      if (mode === 'signup' && !accepted)
        err.terms = 'Accept the terms to continue.'
    }

    setErrors(err)
    if (Object.keys(err).length) {
      setStatus('')
      return
    }

    setLoading(true)
    setSuccess(false)
    setStatus('')

    window.setTimeout(() => {
      setLoading(false)
      if (mode === 'recover') {
        setSuccess(false)
        setStatus(
          'Email reset is not connected in this local preview. Use the demo credentials below or create a new local account.'
        )
      } else if (mode === 'signup') {
        const res = signup(email, password)
        if (!res.ok) {
          setStatus(res.error || 'Could not create account.')
          return
        }
        navigate('/onboarding', { replace: true })
      } else {
        const res = login(email, password)
        if (!res.ok) {
          setStatus(res.error || 'Invalid credentials.')
          return
        }
        finishPostLogin()
      }
    }, 380)
  }

  const headline =
    mode === 'login'
      ? 'Log in or sign up'
      : mode === 'signup'
      ? 'Create your account'
      : 'Reset your password'

  const support =
    mode === 'login'
      ? 'Save your legal conversations, draft notices, and pick up where you left off.'
      : mode === 'signup'
      ? 'Free account to ask Indian legal questions, organize case files, and save drafts.'
      : 'Email password reset is unavailable in this local browser preview. Use the demo credentials below, create a new local account, or continue as guest.'

  const previewPrompt =
    pendingPrompt.trim() ||
    "My landlord won't return my ₹80,000 security deposit in Mumbai."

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
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      {/* Split shell: Left Auth Form | Right Proof Panel */}
      <main
        id="main-content"
        className="auth-split"
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
          minHeight: '100dvh',
        }}
      >
        {/* Left Auth Column */}
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            padding: '22px 28px 28px',
            background: 'var(--bg)',
          }}
        >
          <AmbientBackdrop variant="auth" />
          <header
            style={{
              position: 'relative',
              zIndex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              maxWidth: 440,
              width: '100%',
              margin: '0 auto',
            }}
          >
            <BrandMark to="/" size={18} />
            <Link
              to="/"
              style={{
                fontSize: 12.5,
                color: 'var(--muted)',
                padding: '6px 10px',
                borderRadius: 999,
                border: '1px solid var(--line)',
              }}
            >
              Back to home
            </Link>
          </header>

          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
            style={{
              maxWidth: 420,
              width: '100%',
              margin: 'auto',
              padding: '28px 0',
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
            }}
          >
            {/* Segmented Mode Switcher */}
            {mode !== 'recover' && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 4,
                  padding: 4,
                  borderRadius: 999,
                  background: 'var(--surface-card)',
                  border: '1px solid var(--line)',
                }}
              >
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  style={{
                    position: 'relative',
                    height: 36,
                    borderRadius: 999,
                    border: 'none',
                    background: 'transparent',
                    color: mode === 'login' ? 'var(--lime)' : 'var(--muted)',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {mode === 'login' && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: 999,
                        background: 'var(--surface-hover)',
                        zIndex: 0,
                      }}
                    />
                  )}
                  <span style={{ position: 'relative', zIndex: 1 }}>Log in</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  style={{
                    position: 'relative',
                    height: 36,
                    borderRadius: 999,
                    border: 'none',
                    background: 'transparent',
                    color: mode === 'signup' ? 'var(--lime)' : 'var(--muted)',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {mode === 'signup' && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: 999,
                        background: 'var(--surface-hover)',
                        zIndex: 0,
                      }}
                    />
                  )}
                  <span style={{ position: 'relative', zIndex: 1 }}>Sign up</span>
                </button>
              </div>
            )}

            <div>
              <h1
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-serif)',
                  fontWeight: 400,
                  fontSize: 38,
                  lineHeight: 1.06,
                  color: 'var(--ink)',
                }}
              >
                {headline}
              </h1>
              <p
                style={{
                  margin: '8px 0 0',
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: 'var(--muted)',
                }}
              >
                {support}
              </p>
            </div>

            {/* Queued question banner if user came with a pending prompt */}
            {pendingPrompt && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: '1px solid var(--line-lime)',
                  background: 'rgba(215,243,106,0.06)',
                  fontSize: 12,
                  color: 'var(--ink)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Sparkles size={14} color="var(--lime)" style={{ flexShrink: 0 }} />
                <span style={{ lineHeight: 1.4 }}>
                  Ready to ask as guest or signed-in user:{' '}
                  <strong style={{ color: 'var(--lime)' }}>"{pendingPrompt}"</strong>
                </span>
              </div>
            )}

            {/* Honest Guest + Demo Account Options */}
            {mode !== 'recover' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button
                  type="button"
                  onClick={handleContinueAsGuest}
                  className="pressable"
                  style={{
                    width: '100%',
                    minHeight: 46,
                    borderRadius: 999,
                    border: 'none',
                    background: 'var(--lime)',
                    color: 'var(--lime-ink)',
                    fontSize: 13.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  <span>Continue as guest →</span>
                </button>

                <div style={{ position: 'relative' }}>
                  <button
                    type="button"
                    onClick={handleDemoQuickLogin}
                    className="pressable"
                    style={{
                      width: '100%',
                      minHeight: 44,
                      borderRadius: 999,
                      border: '1px solid var(--line-lime)',
                      background: 'rgba(215, 243, 106, 0.08)',
                      color: 'var(--ink)',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                  >
                    <Sparkles size={14} color="var(--lime)" />
                    <span>Continue with Demo account (Rahul A.)</span>
                  </button>
                  <span
                    style={{
                      position: 'absolute',
                      top: -8,
                      right: 12,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: 'var(--surface-chip)',
                      border: '1px solid var(--line-lime)',
                      color: 'var(--lime)',
                      fontSize: 10,
                      fontWeight: 600,
                      letterSpacing: '0.04em',
                    }}
                  >
                    Local preview
                  </span>
                </div>

                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={handleAdminQuickLogin}
                    className="pressable"
                    style={{
                      width: '100%',
                      minHeight: 44,
                      borderRadius: 999,
                      border: '1px solid var(--line)',
                      background: 'var(--surface-hover)',
                      color: 'var(--ink)',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                  >
                    <ShieldCheck size={14} color="var(--lime)" />
                    <span>Continue with Admin account</span>
                  </button>
                )}

                <div
                  style={{
                    fontSize: 11.5,
                    color: 'var(--muted-dim)',
                    textAlign: 'center',
                    lineHeight: 1.45,
                  }}
                >
                  External OAuth is unavailable in this local browser preview.
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 2 }}>
                  <span style={{ flex: 1, height: 1, background: 'var(--line)' }} />
                  <span
                    style={{
                      fontSize: 11,
                      letterSpacing: '0.08em',
                      color: 'var(--muted-dim)',
                      textTransform: 'uppercase',
                    }}
                  >
                    or use local email
                  </span>
                  <span style={{ flex: 1, height: 1, background: 'var(--line)' }} />
                </div>
              </div>
            )}

            <form
              onSubmit={submit}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <Field
                label="Email address"
                type="email"
                name="email"
                autoComplete="email"
                placeholder={DEMO_CREDENTIALS.email}
                value={email}
                onChange={setEmail}
                error={errors.email}
              />

              {mode !== 'recover' && (
                <Field
                  label="Password"
                  type="password"
                  name={mode === 'signup' ? 'new-password' : 'current-password'}
                  autoComplete={
                    mode === 'signup' ? 'new-password' : 'current-password'
                  }
                  placeholder="••••••••"
                  value={password}
                  onChange={setPassword}
                  error={errors.password}
                  action={
                    mode === 'login' ? (
                      <button
                        type="button"
                        onClick={() => switchMode('recover')}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--lime)',
                          fontSize: 12,
                          padding: 0,
                        }}
                      >
                        Forgot password?
                      </button>
                    ) : undefined
                  }
                />
              )}

              {mode === 'signup' && (
                <>
                  <Field
                    label="Confirm password"
                    type="password"
                    name="confirm-password"
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={confirm}
                    onChange={setConfirm}
                    error={errors.confirm}
                  />
                  <label
                    style={{
                      display: 'flex',
                      gap: 10,
                      alignItems: 'flex-start',
                      cursor: 'pointer',
                      fontSize: 12,
                      color: 'var(--muted)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={accepted}
                      onChange={(e) => setAccepted(e.target.checked)}
                      style={{
                        accentColor: 'var(--lime)',
                        marginTop: 2,
                        width: 15,
                        height: 15,
                      }}
                    />
                    <span>
                      I agree to the Terms of Use and Privacy Policy (legal
                      information, not formal legal advice).
                    </span>
                  </label>
                  {errors.terms && (
                    <span style={{ fontSize: 12, color: 'var(--coral)', marginTop: -6 }}>
                      {errors.terms}
                    </span>
                  )}
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  height: 46,
                  borderRadius: 999,
                  border: '1px solid var(--line-strong)',
                  cursor: loading ? 'default' : 'pointer',
                  background: 'var(--surface-hover)',
                  color: 'var(--ink)',
                  fontSize: 14,
                  fontWeight: 600,
                  opacity: loading ? 0.7 : 1,
                  marginTop: 4,
                }}
              >
                {loading
                  ? 'Please wait…'
                  : mode === 'login'
                  ? 'Continue with email'
                  : mode === 'signup'
                  ? 'Create local account'
                  : 'Email reset unavailable in preview'}
              </button>

              {status && (
                <div
                  role="status"
                  style={{
                    fontSize: 12,
                    lineHeight: 1.5,
                    color: success ? 'var(--lime)' : 'var(--amber)',
                    textAlign: 'center',
                  }}
                >
                  {status}
                </div>
              )}

              {mode === 'recover' && (
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--lime)',
                    cursor: 'pointer',
                    fontSize: 13,
                    marginTop: 4,
                  }}
                >
                  ← Back to log in
                </button>
              )}
            </form>

            {/* Demo credential reference footer */}
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--line-subtle)',
                fontSize: 11.5,
                color: 'var(--muted-dim)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <span>
                <span style={{ display: 'block' }}>
                  Demo: <strong style={{ color: 'var(--ink)' }}>{DEMO_CREDENTIALS.email}</strong> /{' '}
                  <strong style={{ color: 'var(--ink)' }}>{DEMO_CREDENTIALS.password}</strong>
                </span>
                <span style={{ display: 'block', marginTop: 3 }}>
                  Admin: <strong style={{ color: 'var(--ink)' }}>{ADMIN_CREDENTIALS.email}</strong> /{' '}
                  <strong style={{ color: 'var(--ink)' }}>{ADMIN_CREDENTIALS.password}</strong>
                </span>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_CREDENTIALS.email)
                    setPassword(DEMO_CREDENTIALS.password)
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--lime)',
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '4px 2px',
                  }}
                >
                  Fill demo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(ADMIN_CREDENTIALS.email)
                    setPassword(ADMIN_CREDENTIALS.password)
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--muted)',
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '4px 2px',
                  }}
                >
                  Fill admin
                </button>
              </span>
            </div>
          </motion.div>

          <footer
            style={{
              textAlign: 'center',
              fontSize: 11,
              color: 'var(--muted-dim)',
              maxWidth: 440,
              margin: '0 auto',
            }}
          >
            Legal information, not formal legal advice. Local browser preview — for legal
            emergencies in India, contact local emergency services directly.
          </footer>
        </div>

        {/* Right Proof Panel */}
        <div
          className="auth-proof-pane"
          style={{
            position: 'relative',
            overflow: 'hidden',
            padding: 36,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--bg-elevated)',
            borderLeft: '1px solid var(--line-subtle)',
          }}
        >
          <div
            style={{
              position: 'relative',
              zIndex: 1,
              maxWidth: 460,
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
            }}
          >
            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--font-serif)',
                fontWeight: 400,
                fontSize: 40,
                lineHeight: 1.08,
                color: 'var(--ink)',
              }}
            >
              Legal clarity,{' '}
              <span style={{ fontStyle: 'italic', color: 'var(--lime)' }}>
                not legal jargon.
              </span>
            </h2>

            {/* Prompt pill preview */}
            <div
              style={{
                background: 'var(--surface-card)',
                border: '1px solid var(--line-strong)',
                borderRadius: 16,
                padding: '14px 14px 14px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
              }}
            >
              <span style={{ fontSize: 13.5, color: 'var(--ink)', lineHeight: 1.45 }}>
                {previewPrompt}
              </span>
              <span
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: 'var(--lime)',
                  color: 'var(--lime-ink)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <ArrowUp size={15} />
              </span>
            </div>

            {/* Feature preview card */}
            <div
              style={{
                background: 'var(--surface-card)',
                border: '1px solid var(--line)',
                borderRadius: 16,
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ fontSize: 11, letterSpacing: '0.1em', color: 'var(--lime)', fontWeight: 600 }}>
                GUEST & LOCAL ACCOUNT WORKSPACE
              </div>
              {[
                {
                  icon: Scale,
                  title: 'Conversational AI legal information',
                  sub: 'Explore BNS 2023, Rent Control, Motor Vehicles & Consumer laws in English or Tamil.',
                },
                {
                  icon: Check,
                  title: 'On-demand Draft Canvas',
                  sub: 'Generate and edit legal demand notices, RTI applications, or HR replies only when you ask.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Private lawyer requests',
                  sub: 'Apply in chat when you need counsel. Lawyers are never shown publicly — our team routes them to your case.',
                },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.title} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 6,
                        background: 'rgba(215,243,106,0.12)',
                        color: 'var(--lime)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: 1,
                      }}
                    >
                      <Icon size={13} />
                    </span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{item.title}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.45, marginTop: 2 }}>
                        {item.sub}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </main>

      <style>{`
        @media (max-width: 900px) {
          .auth-split {
            grid-template-columns: 1fr !important;
          }
          .auth-proof-pane {
            display: none !important;
          }
        }
      `}</style>
    </div>
  )
}
