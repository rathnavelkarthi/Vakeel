import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { useAuthIdentity } from '../lib/auth'
import { BrandMark } from '../components/BrandMark'
import { AmbientBackdrop } from '../components/AmbientBackdrop'

const EASE = [0.22, 1, 0.36, 1] as const
type Step = 0 | 1 | 2 | 3 | 4

const PURPOSE = [
  {
    id: 'understand',
    label: 'Understand my rights',
    detail: 'What the law says about my situation',
  },
  {
    id: 'next-step',
    label: 'Know my next step',
    detail: 'What I can do, in plain language',
  },
  {
    id: 'documents',
    label: 'Prepare documents',
    detail: 'What to gather and how to file it',
  },
  {
    id: 'lawyer',
    label: 'Need a lawyer',
    detail: 'Apply in chat when you need professional help',
  },
]

const TOPICS = [
  { id: 'family', label: 'Family & marriage' },
  { id: 'work', label: 'Work & salary' },
  { id: 'housing', label: 'Rental & housing' },
  { id: 'consumer', label: 'Consumer rights' },
  { id: 'police', label: 'Police & traffic' },
  { id: 'other', label: 'Something else' },
]

function Bubble({
  from,
  children,
  reduced,
  delay = 0,
}: {
  from: 'agent' | 'user'
  children: React.ReactNode
  reduced: boolean | null
  delay?: number
}) {
  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        reduced ? { duration: 0 } : { duration: 0.5, ease: EASE, delay }
      }
      style={{
        alignSelf: from === 'agent' ? 'flex-start' : 'flex-end',
        maxWidth: '86%',
        padding: '13px 16px',
        borderRadius:
          from === 'agent' ? '16px 16px 16px 4px' : '16px 16px 4px 16px',
        background:
          from === 'agent'
            ? 'rgba(255,255,255,0.07)'
            : 'rgba(215,243,106,0.16)',
        border:
          from === 'agent'
            ? '1px solid var(--line)'
            : '1px solid var(--line-lime)',
        color: 'var(--ink)',
        fontSize: 14,
        lineHeight: 1.55,
      }}
    >
      {children}
    </motion.div>
  )
}

function Choice({
  label,
  detail,
  chosen,
  onClick,
  reduced,
  delay,
}: {
  label: string
  detail?: string
  chosen: boolean
  onClick: () => void
  reduced: boolean | null
  delay: number
}) {
  const [hover, setHover] = useState(false)
  return (
    <motion.button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      initial={reduced ? { opacity: 0 } : { opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      whileTap={reduced ? undefined : { scale: 0.99 }}
      transition={
        reduced ? { duration: 0 } : { duration: 0.45, ease: EASE, delay }
      }
      style={{
        width: '100%',
        textAlign: 'left',
        cursor: 'pointer',
        padding: '13px 15px',
        borderRadius: 12,
        border:
          '1px solid ' +
          (chosen ? 'var(--lime)' : hover ? 'var(--line-lime)' : 'var(--line)'),
        background: chosen
          ? 'rgba(215,243,106,0.10)'
          : hover
          ? 'rgba(255,255,255,0.05)'
          : 'var(--surface-card)',
        color: 'var(--ink)',
        transition: 'background 0.2s ease, border-color 0.2s ease',
      }}
    >
      <span style={{ fontSize: 14, fontWeight: 500 }}>{label}</span>
      {detail && (
        <span
          style={{
            display: 'block',
            marginTop: 3,
            fontSize: 12,
            color: 'var(--muted)',
          }}
        >
          {detail}
        </span>
      )}
    </motion.button>
  )
}

function Next({
  onClick,
  label = 'Continue',
  reduced,
}: {
  onClick: () => void
  label?: string
  reduced: boolean | null
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={reduced ? undefined : { scale: 1.02 }}
      whileTap={reduced ? undefined : { scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      style={{
        alignSelf: 'flex-end',
        marginTop: 4,
        minHeight: 44,
        padding: '0 22px',
        borderRadius: 22,
        border: 'none',
        cursor: 'pointer',
        background: 'var(--lime)',
        color: 'var(--lime-ink)',
        fontSize: 14,
        fontWeight: 600,
      }}
    >
      {label}
    </motion.button>
  )
}

export function OnboardingPage() {
  const navigate = useNavigate()
  const { updateProfile } = useAuthIdentity()
  const reduced = useReducedMotion()

  const [step, setStep] = useState<Step>(0)
  const [purpose, setPurpose] = useState('')
  const [topic, setTopic] = useState('')
  const [name, setName] = useState('')
  const [nameDraft, setNameDraft] = useState('')

  const advance = () => setStep((s) => Math.min(4, s + 1) as Step)
  const finish = () => {
    if (name) {
      updateProfile({
        name,
        purpose: PURPOSE.find((p) => p.id === purpose)?.label,
        topic: TOPICS.find((t) => t.id === topic)?.label,
      })
    }
    navigate('/profile-setup')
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
      {/* Layout Header */}
      <header
        style={{
          maxWidth: 1120,
          width: '100%',
          margin: '0 auto',
          padding: '18px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <BrandMark to="/" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link
            to="/app"
            style={{
              fontSize: 13,
              color: 'var(--muted)',
              padding: '8px 12px',
            }}
          >
            Continue as guest →
          </Link>
          <Link
            to="/app"
            style={{
              minHeight: 40,
              padding: '10px 18px',
              borderRadius: 999,
              background: 'var(--lime)',
              color: 'var(--lime-ink)',
              fontSize: 13,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            Ask Vakeel AI ↗
          </Link>
        </div>
      </header>

      {/* Onboarding Container */}
      <main
        style={{
          maxWidth: 1120,
          width: '100%',
          margin: '0 auto',
          padding: '0 20px',
          flex: 1,
          display: 'flex',
          alignItems: 'flex-start',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            minHeight: 460,
            overflow: 'hidden',
            borderRadius: 24,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--line-subtle)',
            isolation: 'isolate',
          }}
        >
          <AmbientBackdrop variant="auth" />

          <div
            style={{
              position: 'relative',
              zIndex: 1,
              maxWidth: 560,
              margin: '0 auto',
              padding: '32px 22px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <h1
                style={{
                  margin: 0,
                  fontSize: 17,
                  fontWeight: 700,
                  letterSpacing: '-0.04em',
                }}
              >
                vakeelapp.
              </h1>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                {Math.min(step + 1, 4)} of 4
              </span>
            </div>

            <div
              style={{
                height: 3,
                borderRadius: 2,
                background: 'rgba(255,255,255,0.08)',
                overflow: 'hidden',
              }}
            >
              <motion.div
                animate={{ scaleX: (step + 1) / 5 }}
                transition={{ duration: reduced ? 0 : 0.45, ease: EASE }}
                style={{
                  width: '100%',
                  height: '100%',
                  background: 'var(--lime)',
                  transformOrigin: 'left',
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                marginTop: 6,
              }}
            >
              <Bubble from="agent" reduced={reduced}>
                Ask a question to get started. This workspace helps you understand an
                Indian legal problem and decide what to do next, in plain language.
              </Bubble>

              {step === 0 && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, alignItems: 'center' }}>
                  <Link
                    to="/app"
                    style={{
                      fontSize: 13,
                      color: 'var(--muted)',
                      padding: '8px 12px',
                    }}
                  >
                    Skip & ask directly
                  </Link>
                  <Next reduced={reduced} label="Get started" onClick={advance} />
                </div>
              )}

              {step >= 1 && (
                <Bubble from="agent" reduced={reduced} delay={0.05}>
                  Before we start, what brings you here today?
                </Bubble>
              )}

              {step >= 1 && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    alignItems: 'stretch',
                  }}
                >
                  {PURPOSE.map((p, i) => (
                    <Choice
                      key={p.id}
                      label={p.label}
                      detail={p.detail}
                      chosen={purpose === p.id}
                      onClick={() => setPurpose(p.id)}
                      reduced={reduced}
                      delay={0.08 + i * 0.06}
                    />
                  ))}
                  {purpose && step === 1 && (
                    <Next reduced={reduced} onClick={advance} />
                  )}
                </div>
              )}

              {step >= 2 && (
                <Bubble from="user" reduced={reduced}>
                  {PURPOSE.find((p) => p.id === purpose)?.label}
                </Bubble>
              )}
              {step >= 2 && (
                <Bubble from="agent" reduced={reduced} delay={0.05}>
                  Got it. Which area is this about?
                </Bubble>
              )}
              {step >= 2 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {TOPICS.map((t, i) => (
                    <motion.button
                      key={t.id}
                      type="button"
                      onClick={() => setTopic(t.id)}
                      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: reduced ? 0 : 0.4,
                        ease: EASE,
                        delay: 0.06 * i,
                      }}
                      whileTap={reduced ? undefined : { scale: 0.97 }}
                      style={{
                        cursor: 'pointer',
                        padding: '9px 13px',
                        borderRadius: 20,
                        border: '1px solid ' + (topic === t.id ? 'var(--lime)' : 'var(--line)'),
                        background:
                          topic === t.id
                            ? 'rgba(215,243,106,0.12)'
                            : 'rgba(255,255,255,0.03)',
                        color: 'var(--ink)',
                        fontSize: 13,
                      }}
                    >
                      {t.label}
                    </motion.button>
                  ))}
                  {topic && step === 2 && (
                    <div style={{ width: '100%', display: 'flex', justifyContent: 'flex-end' }}>
                      <Next reduced={reduced} onClick={advance} />
                    </div>
                  )}
                </div>
              )}

              {step >= 3 && (
                <Bubble from="user" reduced={reduced}>
                  {TOPICS.find((t) => t.id === topic)?.label}
                </Bubble>
              )}
              {step >= 3 && (
                <Bubble from="agent" reduced={reduced} delay={0.05}>
                  One last thing — what should I call you?
                </Bubble>
              )}
              {step >= 3 && step < 4 && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder="Your first name"
                    aria-label="Your first name"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && nameDraft.trim()) {
                        setName(nameDraft.trim())
                        advance()
                      }
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      height: 46,
                      padding: '0 14px',
                      borderRadius: 12,
                      border: '1px solid var(--line)',
                      background: 'var(--surface-card)',
                      color: 'var(--ink)',
                      fontSize: 14,
                      outline: 'none',
                    }}
                  />
                  <Next
                    reduced={reduced}
                    label="Save"
                    onClick={() => {
                      if (nameDraft.trim()) {
                        setName(nameDraft.trim())
                        advance()
                      }
                    }}
                  />
                </div>
              )}

              {step >= 4 && (
                <>
                  <Bubble from="user" reduced={reduced}>
                    {name}
                  </Bubble>
                  <Bubble from="agent" reduced={reduced} delay={0.05}>
                    Perfect, {name}. I’m ready — ask me anything about{' '}
                    {TOPICS.find((t) => t.id === topic)?.label.toLowerCase()} and
                    I’ll lay out the relevant Indian laws, your options, and the next step.
                  </Bubble>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                      marginTop: 4,
                    }}
                  >
                    <button
                      type="button"
                      onClick={finish}
                      style={{
                        minHeight: 48,
                        borderRadius: 24,
                        border: 'none',
                        cursor: 'pointer',
                        background: 'var(--lime)',
                        color: 'var(--lime-ink)',
                        fontSize: 14,
                        fontWeight: 600,
                      }}
                    >
                      Continue to profile setup →
                    </button>
                    <span
                      style={{
                        fontSize: 11,
                        lineHeight: 1.5,
                        color: 'var(--muted)',
                        textAlign: 'center',
                      }}
                    >
                      Wakil provides legal information, not formal legal advice — for
                      emergencies, contact local services directly.
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer
        style={{
          maxWidth: 1120,
          width: '100%',
          margin: '0 auto',
          padding: '28px 24px 32px',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          fontSize: 12,
          color: 'var(--muted-dim)',
        }}
      >
        <span>© 2026 Vakeelapp · Scoped to Indian law</span>
        <span>Legal information, not formal legal advice.</span>
      </footer>
    </div>
  )
}
