import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { toast } from 'sonner'
import {
  Check,
  FileText,
  Lock,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react'
import { ADVOCATES_LIST, AdvocateProfile } from '../data/mockData'
import { useAuth } from '../lib/auth'
import { AppShell } from '../components/AppShell'
import { SpotlightCard } from '../components/SpotlightCard'

const CANONICAL_PRACTICE_AREAS = [
  'All',
  'Housing & Rent',
  'Traffic & Cyber',
  'Employment & Labour',
  'Consumer & Notices',
  'Property & RERA',
  'Notices & Criminal',
] as const

type PracticeAreaFilter = (typeof CANONICAL_PRACTICE_AREAS)[number]

const SECONDARY_FILTERS = [
  'Tamil / Regional',
  'Under ₹1,500',
  'Available this week',
] as const

type SecondaryFilter = (typeof SECONDARY_FILTERS)[number]

const CONSULT_REQUESTS_KEY = 'vakeel_sample_consult_requests_v1'

interface RecordedSampleRequest {
  advocateId: string
  advocateName: string
  caseId: string
  caseMatter: string
  recordedAt: string
}

function loadRecordedRequests(): RecordedSampleRequest[] {
  try {
    const raw = localStorage.getItem(CONSULT_REQUESTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function formatConsultFee(adv: AdvocateProfile): string {
  if (adv.fee.includes('/ 30 min consult')) return adv.fee
  return `₹${adv.feeAmount.toLocaleString('en-IN')} / 30 min consult`
}

function getConsultationFormat(adv: AdvocateProfile): string {
  const maybe = (adv as AdvocateProfile & { consultationFormat?: string })
    .consultationFormat
  return maybe || 'Online video · Chambers'
}

export function AdvocatesPage() {
  const { cases, activeCaseId } = useAuth()
  const activeCase = cases.find((c) => c.id === activeCaseId) || cases[0]

  const [selectedArea, setSelectedArea] = useState<PracticeAreaFilter>('All')
  const [secondaryFilters, setSecondaryFilters] = useState<SecondaryFilter[]>([])
  const [selectedAdvocate, setSelectedAdvocate] = useState<AdvocateProfile | null>(null)
  const [consentAdvocate, setConsentAdvocate] = useState<AdvocateProfile | null>(null)
  const [consentConfirmed, setConsentConfirmed] = useState(false)
  const [recordedRequests, setRecordedRequests] = useState<RecordedSampleRequest[]>(
    loadRecordedRequests
  )

  useEffect(() => {
    try {
      localStorage.setItem(CONSULT_REQUESTS_KEY, JSON.stringify(recordedRequests))
    } catch {
      // ignore
    }
  }, [recordedRequests])

  function toggleSecondaryFilter(f: SecondaryFilter) {
    setSecondaryFilters((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
    )
  }

  function resetAllFilters() {
    setSelectedArea('All')
    setSecondaryFilters([])
  }

  const filtered = ADVOCATES_LIST.filter((adv) => {
    if (selectedArea !== 'All' && adv.practiceArea !== selectedArea) {
      return false
    }
    if (
      secondaryFilters.includes('Tamil / Regional') &&
      !adv.languages.includes('Tamil') &&
      !adv.languages.includes('Kannada') &&
      !adv.languages.includes('Marathi') &&
      !adv.languages.includes('Malayalam')
    ) {
      return false
    }
    if (secondaryFilters.includes('Under ₹1,500') && adv.feeAmount > 1500) {
      return false
    }
    if (secondaryFilters.includes('Available this week') && !adv.availableThisWeek) {
      return false
    }
    return true
  })

  function openConsentDialog(adv: AdvocateProfile) {
    setSelectedAdvocate(null)
    setConsentConfirmed(false)
    setConsentAdvocate(adv)
  }

  function confirmSampleRequest() {
    if (!consentAdvocate || !consentConfirmed) return
    const nextEntry: RecordedSampleRequest = {
      advocateId: consentAdvocate.id,
      advocateName: consentAdvocate.name,
      caseId: activeCase.id,
      caseMatter: activeCase.matter,
      recordedAt: new Date().toISOString(),
    }
    setRecordedRequests((prev) => {
      const withoutDup = prev.filter((r) => r.advocateId !== consentAdvocate.id)
      return [nextEntry, ...withoutDup]
    })
    toast.success('Sample request recorded — preview mode')
    setConsentAdvocate(null)
    setConsentConfirmed(false)
  }

  const contextPanel = (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.1em',
            color: 'var(--muted-dim)',
          }}
        >
          YOUR BRIEF
        </span>
        <span className="chip chip-lime">PREVIEW</span>
      </div>

      <div
        style={{
          background: 'var(--surface-card)',
          border: '1px solid var(--line)',
          borderRadius: 14,
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div
          style={{
            fontSize: 10,
            fontWeight: 600,
            letterSpacing: '0.1em',
            color: 'var(--muted-dim)',
          }}
        >
          MATTER
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{activeCase.matter}</div>
          <div style={{ fontSize: 12, color: 'var(--muted-dim)', marginTop: 2 }}>
            {activeCase.locationLabel} · {activeCase.amountLabel}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            paddingTop: 8,
            borderTop: '1px solid var(--line-subtle)',
            fontSize: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--muted-dim)' }}>Timeline</span>
            <span>{activeCase.overdue || 'Recent'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--muted-dim)' }}>Evidence</span>
            <span>{activeCase.documents.length} files</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--muted-dim)' }}>Brief readiness</span>
            <span style={{ color: 'var(--lime)' }}>{activeCase.strengthLabel}</span>
          </div>
        </div>
      </div>

      <div
        style={{
          fontSize: 10,
          fontWeight: 600,
          letterSpacing: '0.1em',
          color: 'var(--muted-dim)',
        }}
      >
        WHAT WOULD BE SHARED
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
        {activeCase.whatTheySee.map((item, idx) => (
          <div
            key={`${item}-${idx}`}
            style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--muted)' }}
          >
            {idx === activeCase.whatTheySee.length - 1 ? (
              <Lock size={13} color="var(--lime)" style={{ flexShrink: 0 }} />
            ) : (
              <Check size={13} color="var(--lime)" style={{ flexShrink: 0 }} />
            )}
            <span>{item}</span>
          </div>
        ))}
      </div>

      <div style={{ flex: 1 }} />

      <div
        style={{
          background: 'var(--surface-card)',
          border: '1px solid var(--line-subtle)',
          borderRadius: 12,
          padding: 12,
          display: 'flex',
          gap: 8,
          fontSize: 11,
          color: 'var(--muted-dim)',
          lineHeight: 1.5,
        }}
      >
        <ShieldCheck size={15} color="var(--lime)" style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          Phone number and email stay hidden until you review the brief summary and
          explicitly confirm.
        </span>
      </div>
    </>
  )

  return (
    <AppShell
      headerTitle="Sample advocate directory"
      headerStatus={`${filtered.length} PROFILES`}
      backTo="/app/chat"
      contextPanel={contextPanel}
    >
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px 20px 32px' }}>
        <div
          style={{
            maxWidth: 760,
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
          }}
        >
          <div>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: '0.1em',
                color: 'var(--muted)',
                marginBottom: 8,
              }}
            >
              SAMPLE ADVOCATE DIRECTORY · PREVIEW MODE
            </div>
            <h1
              style={{
                margin: 0,
                fontWeight: 600,
                fontSize: 'clamp(28px, 3.8vw, 38px)',
                lineHeight: 1.12,
                letterSpacing: '-0.035em',
                color: 'var(--ink)',
              }}
            >
              {filtered.length} sample advocate{' '}
              {filtered.length === 1 ? 'profile' : 'profiles'}
            </h1>
            <p
              style={{
                margin: '8px 0 0',
                fontSize: 14,
                lineHeight: 1.55,
                color: 'var(--muted)',
              }}
            >
              Sample advocate profiles for previewing how brief handoff works. Fixed
              consultation fees are shown upfront—no star ratings, promotional tags, or
              paid rankings (aligned with Bar Council of India Rule 36).
            </p>
            <Link
              to="/advocates/join"
              className="pressable"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                marginTop: 12,
                minHeight: 38,
                padding: '0 14px',
                borderRadius: 999,
                border: '1px solid var(--line-lime)',
                background: 'rgba(215,243,106,0.06)',
                color: 'var(--lime)',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Are you an advocate? Apply to join the panel →
            </Link>
          </div>

          {/* Canonical PracticeArea Filter Chips */}
          <div
            role="group"
            aria-label="Filter by practice area"
            style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}
          >
            {CANONICAL_PRACTICE_AREAS.map((area) => {
              const active = selectedArea === area
              return (
                <button
                  key={area}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedArea(area)}
                  className="pressable"
                  style={{
                    minHeight: 44,
                    padding: '7px 14px',
                    borderRadius: 999,
                    border: active
                      ? '1px solid var(--line-lime)'
                      : '1px solid var(--line)',
                    background: active ? 'rgba(215, 243, 106, 0.12)' : 'var(--surface-card)',
                    color: active ? 'var(--lime)' : 'var(--muted)',
                    fontSize: 12.5,
                    fontWeight: active ? 600 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {area}
                </button>
              )
            })}
          </div>

          {/* Secondary Attribute Filters */}
          <div
            role="group"
            aria-label="Additional filters"
            style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}
          >
            {SECONDARY_FILTERS.map((f) => {
              const active = secondaryFilters.includes(f)
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleSecondaryFilter(f)}
                  className="pressable"
                  style={{
                    minHeight: 44,
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: active
                      ? '1px solid var(--line-lime)'
                      : '1px solid var(--line-subtle)',
                    background: active ? 'rgba(215, 243, 106, 0.08)' : 'transparent',
                    color: active ? 'var(--lime)' : 'var(--muted-dim)',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  {f}
                </button>
              )
            })}
            {(selectedArea !== 'All' || secondaryFilters.length > 0) && (
              <button
                type="button"
                onClick={resetAllFilters}
                style={{
                  minHeight: 44,
                  padding: '6px 10px',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--lime)',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <RotateCcw size={12} />
                <span>Reset all filters</span>
              </button>
            )}
          </div>

          <div style={{ fontSize: 12, color: 'var(--muted-dim)' }}>
            Filter neutrally by practice area, languages spoken, court, fixed fee, and
            availability. These cards are illustrative sample profiles—no live Bar Council
            verification or booking backend is connected yet.
          </div>

          {/* Empty Filter State */}
          {filtered.length === 0 ? (
            <div
              style={{
                background: 'var(--surface-card)',
                border: '1px solid var(--line)',
                borderRadius: 16,
                padding: 28,
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>
                No sample profiles match these filters
              </div>
              <div style={{ fontSize: 13, color: 'var(--muted-dim)', maxWidth: 420 }}>
                Try widening your practice area or fee filter to view all sample advocate
                profiles in the preview directory.
              </div>
              <button
                type="button"
                onClick={resetAllFilters}
                className="pressable"
                style={{
                  minHeight: 44,
                  padding: '0 20px',
                  borderRadius: 999,
                  border: 'none',
                  background: 'var(--lime)',
                  color: 'var(--lime-ink)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                gap: 14,
              }}
            >
              {filtered.map((adv, idx) => {
                const requested = recordedRequests.some((r) => r.advocateId === adv.id)
                const feeText = formatConsultFee(adv)
                const formatText = getConsultationFormat(adv)

                return (
                  <SpotlightCard
                    key={adv.id}
                    interactive
                    delay={idx * 0.04}
                    style={{
                      background: 'var(--surface-card)',
                      border: '1px solid var(--line)',
                      borderRadius: 16,
                      padding: 18,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 14,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 10,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            background: 'var(--surface-chip)',
                            border: '1px solid var(--line-lime)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 600,
                            fontSize: 14,
                            color: 'var(--ink)',
                            flexShrink: 0,
                          }}
                        >
                          {adv.initials}
                        </span>
                        <div>
                          <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--ink)' }}>
                            {adv.name}
                          </div>
                          <div
                            style={{
                              fontSize: 12,
                              color: 'var(--muted-dim)',
                              marginTop: 2,
                            }}
                          >
                            {adv.practiceArea} · {adv.city} · {adv.experienceYears ?? 8} yrs
                          </div>
                        </div>
                      </div>

                      <span
                        className="chip"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 10,
                        }}
                      >
                        Sample Profile
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        fontSize: 12,
                        color: 'var(--muted)',
                      }}
                    >
                      <div>
                        <span style={{ color: 'var(--muted-dim)' }}>Courts: </span>
                        <span>{adv.courts.join(' · ')}</span>
                      </div>
                      <div>
                        <span style={{ color: 'var(--muted-dim)' }}>Languages: </span>
                        <span>{adv.languages}</span>
                      </div>
                      <div>
                        <span style={{ color: 'var(--muted-dim)' }}>Format: </span>
                        <span>{formatText}</span>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        gap: 10,
                        fontSize: 12,
                        color: 'var(--muted)',
                      }}
                    >
                      <span style={{ color: 'var(--ink)', fontWeight: 600 }}>
                        {feeText}
                      </span>
                      <span>
                        Next:{' '}
                        <strong style={{ color: 'var(--ink)' }}>{adv.nextAvailable}</strong>
                      </span>
                    </div>

                    {requested && (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '6px 10px',
                          borderRadius: 8,
                          background: 'rgba(215, 243, 106, 0.1)',
                          border: '1px solid var(--line-lime)',
                          color: 'var(--lime)',
                          fontSize: 11.5,
                          fontWeight: 500,
                        }}
                      >
                        <Check size={12} />
                        <span>Sample request recorded — preview mode</span>
                      </div>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        flexWrap: 'wrap',
                        paddingTop: 12,
                        borderTop: '1px solid var(--line-subtle)',
                        marginTop: 'auto',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 10.5,
                          color: 'var(--muted-dim)',
                        }}
                      >
                        {adv.barCouncilId} (sample)
                      </span>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedAdvocate(adv)}
                          className="pressable"
                          style={{
                            minHeight: 44,
                            padding: '8px 14px',
                            borderRadius: 999,
                            border: '1px solid var(--line-strong)',
                            background: 'transparent',
                            color: 'var(--ink)',
                            fontSize: 12,
                            fontWeight: 500,
                            cursor: 'pointer',
                          }}
                        >
                          View profile
                        </button>
                        <button
                          type="button"
                          onClick={() => openConsentDialog(adv)}
                          className="pressable"
                          style={{
                            minHeight: 44,
                            padding: '8px 16px',
                            borderRadius: 999,
                            border: requested ? '1px solid var(--line-lime)' : 'none',
                            background: requested
                              ? 'rgba(215, 243, 106, 0.14)'
                              : 'var(--lime)',
                            color: requested ? 'var(--lime)' : 'var(--lime-ink)',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          {requested ? 'Update sample request' : 'Review & request consult'}
                        </button>
                      </div>
                    </div>
                  </SpotlightCard>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Advocate Profile Modal */}
      <BaseDialog.Root
        open={Boolean(selectedAdvocate)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSelectedAdvocate(null)
        }}
      >
        <BaseDialog.Portal>
          <BaseDialog.Backdrop className="base-dialog-backdrop" style={{ zIndex: 60 }} />
          <BaseDialog.Popup
            className="base-dialog-popup modal-card"
            aria-labelledby="advocate-modal-title"
            style={{ zIndex: 65, maxWidth: 480 }}
          >
            {selectedAdvocate && (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span className="chip">Sample Profile · Preview</span>
                  <BaseDialog.Close
                    type="button"
                    aria-label="Close advocate profile"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--muted)',
                      cursor: 'pointer',
                      padding: 6,
                      minWidth: 44,
                      minHeight: 44,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <X size={18} />
                  </BaseDialog.Close>
                </div>
              <div>
                <h2
                  id="advocate-modal-title"
                  style={{
                    margin: 0,
                    fontFamily: 'var(--font-serif)',
                    fontSize: 28,
                    fontWeight: 400,
                    color: 'var(--ink)',
                  }}
                >
                  {selectedAdvocate.name}
                </h2>
                <div style={{ fontSize: 13, color: 'var(--muted-dim)', marginTop: 4 }}>
                  {selectedAdvocate.practiceArea} · {selectedAdvocate.city} ·{' '}
                  {selectedAdvocate.experienceYears ?? 8} yrs at the Bar
                </div>
              </div>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: 'var(--muted)' }}>
                {selectedAdvocate.bio}
              </p>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  padding: 12,
                  borderRadius: 12,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--line-subtle)',
                  fontSize: 12,
                  color: 'var(--muted-dim)',
                }}
              >
                <div>
                  <strong style={{ color: 'var(--ink)' }}>Sample Bar Council ID:</strong>{' '}
                  {selectedAdvocate.barCouncilId} (placeholder — verification pending)
                </div>
                <div>
                  <strong style={{ color: 'var(--ink)' }}>Courts practiced:</strong>{' '}
                  {selectedAdvocate.courts.join(' · ')}
                </div>
                <div>
                  <strong style={{ color: 'var(--ink)' }}>Languages:</strong>{' '}
                  {selectedAdvocate.languages}
                </div>
                <div>
                  <strong style={{ color: 'var(--ink)' }}>Format & fee:</strong>{' '}
                  {getConsultationFormat(selectedAdvocate)} ·{' '}
                  {formatConsultFee(selectedAdvocate)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => openConsentDialog(selectedAdvocate)}
                className="pressable"
                style={{
                  marginTop: 6,
                  minHeight: 44,
                  borderRadius: 999,
                  border: 'none',
                  background: 'var(--lime)',
                  color: 'var(--lime-ink)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Review brief & request consult ({formatConsultFee(selectedAdvocate)})
              </button>
              </>
            )}
          </BaseDialog.Popup>
        </BaseDialog.Portal>
      </BaseDialog.Root>

      {/* Explicit Consent Confirmation Modal */}
      <BaseDialog.Root
        open={Boolean(consentAdvocate)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setConsentAdvocate(null)
        }}
      >
        <BaseDialog.Portal>
          <BaseDialog.Backdrop className="base-dialog-backdrop" style={{ zIndex: 70 }} />
          <BaseDialog.Popup
            className="base-dialog-popup modal-card"
            aria-labelledby="consent-modal-title"
            style={{ zIndex: 75, maxWidth: 490 }}
          >
            {consentAdvocate && (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span className="chip">CONSENT CHECK · PREVIEW MODE</span>
                  <BaseDialog.Close
                    type="button"
                    aria-label="Close consent dialog"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--muted)',
                      cursor: 'pointer',
                      padding: 6,
                      minWidth: 44,
                      minHeight: 44,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <X size={18} />
                  </BaseDialog.Close>
                </div>

              <div>
                <h2
                  id="consent-modal-title"
                  style={{
                    margin: 0,
                    fontFamily: 'var(--font-serif)',
                    fontSize: 26,
                    fontWeight: 400,
                    color: 'var(--ink)',
                  }}
                >
                  Confirm brief summary to share
                </h2>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4 }}>
                  For {consentAdvocate.name} · {formatConsultFee(consentAdvocate)} ·{' '}
                  {consentAdvocate.nextAvailable}
                </div>
              </div>

              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: 'rgba(244, 241, 232, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  fontSize: 12.5,
                }}
              >
                <div
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    letterSpacing: '0.08em',
                    color: 'var(--muted-dim)',
                  }}
                >
                  BRIEF SUMMARY INCLUDED
                </div>
                <div style={{ color: 'var(--ink)', fontWeight: 600 }}>
                  {activeCase.matter}
                </div>
                <div style={{ color: 'var(--muted)' }}>
                  Location: {activeCase.locationLabel} · Amount: {activeCase.amountLabel}
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    color: 'var(--muted-dim)',
                    fontSize: 12,
                  }}
                >
                  <FileText size={12} color="var(--muted-dim)" />
                  <span>
                    {activeCase.documents.length > 0
                      ? `Document titles: ${activeCase.documents
                          .map((d) => d.name)
                          .join(', ')}`
                      : 'No documents attached'}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    paddingTop: 8,
                    borderTop: '1px solid var(--line-subtle)',
                    color: 'var(--ink)',
                    fontSize: 12,
                  }}
                >
                  <Lock size={12} color="var(--lime)" />
                  <span>
                    Phone number and email remain hidden until you explicitly confirm.
                  </span>
                </div>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  fontSize: 12.5,
                  lineHeight: 1.45,
                  color: 'var(--muted)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={consentConfirmed}
                  onChange={(e) => setConsentConfirmed(e.target.checked)}
                  style={{
                    marginTop: 2,
                    width: 16,
                    height: 16,
                    accentColor: 'var(--lime)',
                    flexShrink: 0,
                  }}
                />
                <span>
                  I understand this is a preview directory using sample advocate profiles
                  and want to save a local sample request in this browser.
                </span>
              </label>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 10,
                  marginTop: 6,
                }}
              >
                <button
                  type="button"
                  onClick={() => setConsentAdvocate(null)}
                  className="pressable"
                  style={{
                    minHeight: 44,
                    padding: '0 22px',
                    borderRadius: 999,
                    border: '1px solid var(--line)',
                    background: 'transparent',
                    color: 'var(--muted)',
                    fontSize: 13,
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!consentConfirmed}
                  onClick={confirmSampleRequest}
                  className="pressable"
                  style={{
                    minHeight: 44,
                    padding: '0 24px',
                    borderRadius: 999,
                    border: 'none',
                    background: 'var(--lime)',
                    color: 'var(--lime-ink)',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: consentConfirmed ? 'pointer' : 'not-allowed',
                    opacity: consentConfirmed ? 1 : 0.45,
                  }}
                >
                  Confirm sample request
                </button>
              </div>
              </>
            )}
          </BaseDialog.Popup>
        </BaseDialog.Portal>
      </BaseDialog.Root>
    </AppShell>
  )
}
