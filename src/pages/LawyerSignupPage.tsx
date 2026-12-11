import React, { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Database,
  Gavel,
  IndianRupee,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { PRACTICE_AREAS, PracticeArea } from '../data/mockData'
import { useAuth } from '../lib/auth'
import {
  fetchApplicationByToken,
  isCloudApplicationId,
  lastSubmittedToken,
  validateApplication,
} from '../lib/lawyerApplications'
import { BrandMark } from '../components/BrandMark'
import { AmbientBackdrop } from '../components/AmbientBackdrop'
import '../styles/app.css'

const EASE = [0.22, 1, 0.36, 1] as const

const STEPS = [
  {
    icon: BadgeCheck,
    title: 'Verify your enrolment',
    detail:
      'We check your Bar Council number and practice details before any profile goes live.',
  },
  {
    icon: Users,
    title: 'Receive matched requests',
    detail:
      'Complainants ask for help in chat. Our team reviews each request and routes it to the right practice area and city.',
  },
  {
    icon: IndianRupee,
    title: 'Set your fixed fee',
    detail:
      'You decide the fee for a 30-minute consult. No star ratings, no paid ranking, no bidding.',
  },
]

interface FieldProps {
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}

function Field({ label, hint, error, children }: FieldProps) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>
        {label}
      </span>
      {children}
      {hint && !error && (
        <span style={{ fontSize: 11, color: 'var(--muted-dim)' }}>{hint}</span>
      )}
      {error && <span style={{ fontSize: 11.5, color: 'var(--coral)' }}>{error}</span>}
    </label>
  )
}

const inputStyle: React.CSSProperties = {
  height: 44,
  borderRadius: 10,
  border: '1px solid var(--line)',
  background: 'var(--bg)',
  color: 'var(--ink)',
  padding: '0 12px',
  fontSize: 13.5,
  outline: 'none',
  width: '100%',
}

export function LawyerSignupPage() {
  const reduced = useReducedMotion()
  const { submitLawyerApplication } = useAuth()
  const formId = useId()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [barCouncilId, setBarCouncilId] = useState('')
  const [city, setCity] = useState('')
  const [practiceArea, setPracticeArea] = useState<PracticeArea>('Housing & Rent')
  const [experienceYears, setExperienceYears] = useState('5')
  const [languages, setLanguages] = useState('English')
  const [courts, setCourts] = useState('')
  const [feeAmount, setFeeAmount] = useState('1500')
  const [bio, setBio] = useState('')
  const [accepted, setAccepted] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [reference, setReference] = useState<string | null>(null)

  const input: Parameters<typeof validateApplication>[0] = {
    fullName,
    email,
    phone,
    barCouncilId,
    city,
    practiceArea,
    experienceYears: Number(experienceYears) || 0,
    languages,
    courts,
    feeAmount: Number(feeAmount) || 0,
    bio,
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    const nextErrors = validateApplication(input)
    if (!accepted) nextErrors.terms = 'Accept the panel terms to continue.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setStatus('Check the highlighted fields and try again.')
      return
    }
    setStatus('')
    setSaving(true)
    const res = await submitLawyerApplication(input)
    if (!res.ok) {
      setSaving(false)
      setStatus(res.error || 'Could not save your application.')
      return
    }
    const id = res.id || ''
    // The row can be written even when the insert returned nothing readable.
    // Present the token to read the cloud row back before falling back to the
    // local draft id, so a saved application never looks like a lost one.
    const token = lastSubmittedToken()
    const cloudRow =
      !isCloudApplicationId(id) && token ? await fetchApplicationByToken(token) : null
    setSaving(false)
    setReference(cloudRow?.id || id || null)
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
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <AmbientBackdrop variant="auth" />

      <header
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: 1120,
          width: '100%',
          margin: '0 auto',
          padding: '18px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <BrandMark to="/" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link
            to="/app/advocates"
            className="pressable"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12.5,
              color: 'var(--muted)',
              padding: '8px 12px',
              borderRadius: 999,
              border: '1px solid var(--line)',
            }}
          >
            <ArrowLeft size={13} /> Directory
          </Link>
          <Link
            to="/app"
            className="pressable"
            style={{
              minHeight: 38,
              padding: '0 16px',
              borderRadius: 999,
              background: 'var(--ink)',
              color: 'var(--lime-ink)',
              fontSize: 12.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            Ask Vakeel AI
          </Link>
        </div>
      </header>

      <main
        id="main-content"
        style={{
          position: 'relative',
          zIndex: 1,
          flex: 1,
          maxWidth: 1120,
          width: '100%',
          margin: '0 auto',
          padding: '12px 24px 64px',
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 0.95fr) minmax(0, 1.05fr)',
          gap: 40,
          alignItems: 'start',
        }}
        className="lawyer-signup-grid"
      >
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.45, ease: EASE }}
          style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingTop: 8 }}
        >
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              letterSpacing: '0.12em',
              color: 'var(--lime)',
            }}
          >
            GUIDANCE PANEL · ADVOCATE SIGNUP
          </span>
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--font-serif)',
              fontWeight: 400,
              fontSize: 'clamp(32px, 4vw, 46px)',
              lineHeight: 1.06,
            }}
          >
            Join the panel.
            <br />
            <span style={{ fontStyle: 'italic', color: 'var(--lime)' }}>
              Get matched requests.
            </span>
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: 14.5,
              lineHeight: 1.6,
              color: 'var(--muted)',
              maxWidth: 440,
            }}
          >
            Vakeelapp users ask for a lawyer inside chat. Our team reviews each case and
            routes it to a verified advocate in the right city and practice area. Apply
            here and we will contact you.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {STEPS.map((step) => (
              <div
                key={step.title}
                style={{
                  display: 'flex',
                  gap: 12,
                  padding: 14,
                  borderRadius: 14,
                  border: '1px solid var(--line-subtle)',
                  background: 'var(--surface-card)',
                }}
              >
                <span
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    background: 'rgba(215,243,106,0.12)',
                    color: 'var(--lime)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <step.icon size={15} />
                </span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{step.title}</div>
                  <div
                    style={{
                      fontSize: 12,
                      color: 'var(--muted)',
                      lineHeight: 1.5,
                      marginTop: 3,
                    }}
                  >
                    {step.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'flex-start',
              fontSize: 11.5,
              lineHeight: 1.5,
              color: 'var(--muted-dim)',
              padding: '10px 12px',
              borderRadius: 10,
              border: '1px dashed var(--line)',
            }}
          >
            <Database size={13} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Your application is saved in the Vakeelapp database and appears in the admin
              dashboard for review. Approved profiles are listed publicly with your name,
              practice area, city, courts and fixed consult fee.
            </span>
          </div>
        </motion.div>

        {reference ? (
          <motion.section
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.4, ease: EASE }}
            style={{
              background: 'var(--surface-card)',
              border: '1px solid var(--line-lime)',
              borderRadius: 20,
              padding: 28,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <CheckCircle2 size={28} color="var(--lime)" />
            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--font-serif)',
                fontWeight: 400,
                fontSize: 30,
              }}
            >
              Application received, {fullName.split(' ')[0] || 'Advocate'}.
            </h2>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--muted)' }}>
              Reference{' '}
              <strong style={{ color: 'var(--ink)' }}>
                {reference.slice(0, 8).toUpperCase()}
              </strong>
              . Our team reviews enrolments in about 2 working days. We will email{' '}
              <strong style={{ color: 'var(--ink)' }}>{email}</strong> with the next step.
            </p>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                padding: 14,
                borderRadius: 12,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--line-subtle)',
                fontSize: 12.5,
                color: 'var(--muted)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={13} color="var(--lime)" /> Enrolment number sent for
                verification
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={13} color="var(--lime)" /> {city} · {practiceArea}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock3 size={13} color="var(--lime)" /> Status: New — waiting for review
              </span>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              <Link
                to="/app/advocates"
                className="pressable"
                style={{
                  minHeight: 42,
                  padding: '0 18px',
                  borderRadius: 999,
                  background: 'var(--lime)',
                  color: 'var(--lime-ink)',
                  fontSize: 13,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                View the directory
              </Link>
              <button
                type="button"
                className="pressable"
                onClick={() => {
                  setReference(null)
                  setFullName('')
                  setEmail('')
                  setPhone('')
                  setBarCouncilId('')
                  setCity('')
                  setCourts('')
                  setBio('')
                  setAccepted(false)
                  setStatus('')
                }}
                style={{
                  minHeight: 42,
                  padding: '0 18px',
                  borderRadius: 999,
                  border: '1px solid var(--line)',
                  background: 'transparent',
                  color: 'var(--muted)',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                Submit another application
              </button>
            </div>
          </motion.section>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            aria-labelledby={`${formId}-title`}
            style={{
              background: 'var(--surface-card)',
              border: '1px solid var(--line)',
              borderRadius: 20,
              padding: 26,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 10.5,
                  letterSpacing: '0.1em',
                  color: 'var(--lime)',
                  fontWeight: 600,
                }}
              >
                ADVOCATE APPLICATION · 8 FIELDS
              </div>
              <h2
                id={`${formId}-title`}
                style={{
                  margin: '6px 0 0',
                  fontFamily: 'var(--font-serif)',
                  fontWeight: 400,
                  fontSize: 27,
                }}
              >
                Your practice details
              </h2>
            </div>

            <Field label="Full name" error={errors.fullName}>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Adv. Ananya Verma"
                autoComplete="name"
                aria-invalid={Boolean(errors.fullName)}
                style={inputStyle}
              />
            </Field>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 12,
              }}
            >
              <Field label="Email" error={errors.email}>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@chambers.in"
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  style={inputStyle}
                />
              </Field>
              <Field label="Phone" error={errors.phone}>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98765 43210"
                  autoComplete="tel"
                  aria-invalid={Boolean(errors.phone)}
                  style={inputStyle}
                />
              </Field>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 12,
              }}
            >
              <Field
                label="Bar Council enrolment number"
                hint="Example: MS/1234/2015"
                error={errors.barCouncilId}
              >
                <input
                  value={barCouncilId}
                  onChange={(e) => setBarCouncilId(e.target.value)}
                  placeholder="MS/1234/2015"
                  aria-invalid={Boolean(errors.barCouncilId)}
                  style={inputStyle}
                />
              </Field>
              <Field label="City" error={errors.city}>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Chennai"
                  autoComplete="address-level2"
                  aria-invalid={Boolean(errors.city)}
                  style={inputStyle}
                />
              </Field>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 12,
              }}
            >
              <Field label="Practice area">
                <select
                  value={practiceArea}
                  onChange={(e) => setPracticeArea(e.target.value as PracticeArea)}
                  style={inputStyle}
                >
                  {PRACTICE_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Years at the Bar" error={errors.experienceYears}>
                <input
                  type="number"
                  min={0}
                  max={70}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  style={inputStyle}
                />
              </Field>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 12,
              }}
            >
              <Field label="Languages" hint="Comma separated">
                <input
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  placeholder="English, Tamil"
                  style={inputStyle}
                />
              </Field>
              <Field label="Consult fee (₹ / 30 min)">
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(e.target.value)}
                  style={inputStyle}
                />
              </Field>
            </div>

            <Field label="Courts you practise in">
              <input
                value={courts}
                onChange={(e) => setCourts(e.target.value)}
                placeholder="Madras High Court, Chennai Rent Authority"
                style={inputStyle}
              />
            </Field>

            <Field
              label="About your practice"
              hint={`${bio.trim().length}/40 characters minimum`}
              error={errors.bio}
            >
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={4}
                placeholder="Describe the matters you handle, in plain language."
                aria-invalid={Boolean(errors.bio)}
                style={{
                  ...inputStyle,
                  height: 'auto',
                  padding: 12,
                  resize: 'vertical',
                  lineHeight: 1.5,
                }}
              />
            </Field>

            <label
              style={{
                display: 'flex',
                gap: 10,
                alignItems: 'flex-start',
                cursor: 'pointer',
                fontSize: 12,
                lineHeight: 1.5,
                color: 'var(--muted)',
              }}
            >
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                style={{ accentColor: 'var(--lime)', marginTop: 2, width: 15, height: 15 }}
              />
              <span>
                I confirm these details are true, I hold a valid Bar Council enrolment,
                and I accept the panel terms and the Bar Council of India advertising
                rules.
              </span>
            </label>
            {errors.terms && (
              <span style={{ fontSize: 12, color: 'var(--coral)', marginTop: -6 }}>
                {errors.terms}
              </span>
            )}

            <button
              type="submit"
              disabled={saving}
              style={{
                minHeight: 48,
                borderRadius: 999,
                border: 'none',
                background: 'var(--lime)',
                color: 'var(--lime-ink)',
                fontSize: 14,
                fontWeight: 600,
                cursor: saving ? 'default' : 'pointer',
                opacity: saving ? 0.7 : 1,
                marginTop: 2,
              }}
            >
              {saving ? 'Sending application…' : 'Apply to join the panel'}
            </button>

            {status && (
              <div role="status" style={{ fontSize: 12, color: 'var(--amber)', textAlign: 'center' }}>
                {status}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 11.5,
                color: 'var(--muted-dim)',
              }}
            >
              <Gavel size={12} />
              <span>
                Already working with us? <Link to="/login?next=/admin" style={{ color: 'var(--lime)' }}>Open the admin dashboard</Link>
              </span>
            </div>
          </form>
        )}
      </main>

      <style>{`
        @media (max-width: 900px) {
          .lawyer-signup-grid {
            grid-template-columns: 1fr !important;
            gap: 24px !important;
          }
        }
      `}</style>
    </div>
  )
}

export default LawyerSignupPage
