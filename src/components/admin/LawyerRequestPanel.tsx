import React, { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ArrowRight, Check, Clock3, Users } from 'lucide-react'
import {
  ADVOCATES_LIST,
  AdvocateProfile,
  LawyerRequest,
  PracticeArea,
} from '../../data/mockData'
import { useAuth } from '../../lib/auth'

const AREA_HINTS: [string, PracticeArea][] = [
  ['deposit', 'Housing & Rent'],
  ['rent', 'Housing & Rent'],
  ['landlord', 'Housing & Rent'],
  ['challan', 'Traffic & Cyber'],
  ['traffic', 'Traffic & Cyber'],
  ['cyber', 'Traffic & Cyber'],
  ['salary', 'Employment & Labour'],
  ['wage', 'Employment & Labour'],
  ['employer', 'Employment & Labour'],
  ['consumer', 'Consumer & Notices'],
  ['refund', 'Consumer & Notices'],
  ['notice', 'Consumer & Notices'],
  ['rera', 'Property & RERA'],
  ['property', 'Property & RERA'],
  ['criminal', 'Notices & Criminal'],
  ['fir', 'Notices & Criminal'],
]

function scoreAdvocate(adv: AdvocateProfile, request: LawyerRequest): number {
  const haystack = `${request.matter} ${request.caseTitle} ${request.message}`.toLowerCase()
  let score = 0
  const hinted = AREA_HINTS.filter(([word]) => haystack.includes(word)).map(
    ([, area]) => area
  )
  if (hinted.includes(adv.practiceArea)) score += 4
  if (adv.city.toLowerCase() === request.city.toLowerCase()) score += 3
  if (adv.availableThisWeek) score += 1
  return score
}

const CARD: React.CSSProperties = {
  background: 'var(--surface-card)',
  border: '1px solid var(--line-subtle)',
  borderRadius: 14,
  padding: 18,
}

const statusColor = (status: LawyerRequest['status']) =>
  status === 'ROUTED'
    ? 'var(--lime)'
    : status === 'REVIEWING'
    ? 'var(--amber)'
    : 'var(--muted)'

export function LawyerRequestPanel() {
  const {
    lawyerRequests,
    assignAdvocatesToRequest,
    updateLawyerRequestStatus,
  } = useAuth()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [filter, setFilter] = useState<'ALL' | LawyerRequest['status']>('ALL')

  const sorted = useMemo(
    () =>
      [...lawyerRequests].sort(
        (a, b) => b.createdAt.localeCompare(a.createdAt)
      ),
    [lawyerRequests]
  )
  const visible = sorted.filter(
    (r) => filter === 'ALL' || r.status === filter
  )
  const selected =
    visible.find((r) => r.id === selectedId) || visible[0] || sorted[0]

  const recommended = useMemo(() => {
    if (!selected) return []
    return [...ADVOCATES_LIST]
      .map((adv) => ({ adv, score: scoreAdvocate(adv, selected) }))
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.adv)
  }, [selected])

  function selectRequest(request: LawyerRequest) {
    setSelectedId(request.id)
    setPicked(request.assignedAdvocateIds)
    setNote(request.note || '')
  }

  function toggleAdvocate(id: string) {
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  function route() {
    if (!selected || picked.length === 0) {
      toast.error('Select at least one lawyer to route.')
      return
    }
    assignAdvocatesToRequest(selected.id, picked, note)
    toast.success(`Routed ${picked.length} lawyer${picked.length > 1 ? 's' : ''} to ${selected.caseTitle}`)
  }

  const counts = {
    NEW: sorted.filter((r) => r.status === 'NEW').length,
    REVIEWING: sorted.filter((r) => r.status === 'REVIEWING').length,
    ROUTED: sorted.filter((r) => r.status === 'ROUTED').length,
  }

  return (
    <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <Users size={16} color="var(--lime)" />
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 20, margin: 0 }}>
            Advocate requests
          </h2>
          <span className="chip">{sorted.length}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {(['ALL', 'NEW', 'REVIEWING', 'ROUTED'] as const).map((f) => (
            <button
              key={f}
              type="button"
              className="pressable"
              onClick={() => setFilter(f)}
              style={{
                minHeight: 32,
                padding: '0 10px',
                borderRadius: 999,
                border: '1px solid ' + (filter === f ? 'var(--line-lime)' : 'var(--line)'),
                background: filter === f ? 'rgba(215,243,106,0.08)' : 'transparent',
                color: filter === f ? 'var(--lime)' : 'var(--muted)',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {f === 'ALL' ? `All ${sorted.length}` : `${f} ${counts[f]}`}
            </button>
          ))}
        </div>
      </div>

      {sorted.length === 0 ? (
        <div
          style={{
            padding: '26px 16px',
            textAlign: 'center',
            border: '1px dashed var(--line)',
            borderRadius: 12,
            color: 'var(--muted-dim)',
            fontSize: 12.5,
            lineHeight: 1.6,
          }}
        >
          No advocate requests yet. When a user types “apply” or asks for a lawyer in
          chat, the request appears here for routing.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 0.85fr) minmax(0, 1.15fr)',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {visible.map((r) => (
              <button
                key={r.id}
                type="button"
                className="pressable"
                onClick={() => selectRequest(r)}
                style={{
                  textAlign: 'left',
                  padding: '11px 12px',
                  borderRadius: 10,
                  border:
                    selected?.id === r.id
                      ? '1px solid var(--line-lime)'
                      : '1px solid var(--line-subtle)',
                  background:
                    selected?.id === r.id
                      ? 'rgba(215,243,106,0.06)'
                      : 'var(--bg-elevated)',
                  cursor: 'pointer',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 13, color: 'var(--ink)', fontWeight: 600 }}>
                    {r.caseTitle}
                  </span>
                  <span style={{ fontSize: 10, color: statusColor(r.status), fontWeight: 700 }}>
                    {r.status}
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--muted-dim)', marginTop: 4 }}>
                  {r.userName} · {r.city} · {r.id.replace('req-', '#')}
                </div>
                <div
                  style={{
                    fontSize: 11.5,
                    color: 'var(--muted)',
                    marginTop: 6,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  “{r.message}”
                </div>
              </button>
            ))}
          </div>

          {selected && (
            <div
              style={{
                border: '1px solid var(--line-subtle)',
                borderRadius: 12,
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: 10.5, letterSpacing: '0.08em', color: 'var(--muted-dim)' }}>
                  REQUEST DETAIL
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)', marginTop: 4 }}>
                  {selected.caseTitle}
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6, marginTop: 4 }}>
                  {selected.userEmail} · {selected.city} · {selected.matter}
                </div>
                <div
                  style={{
                    marginTop: 8,
                    padding: '9px 11px',
                    borderRadius: 8,
                    background: 'var(--bg-elevated)',
                    fontSize: 12.5,
                    color: 'var(--ink)',
                    lineHeight: 1.55,
                  }}
                >
                  “{selected.message}”
                </div>
              </div>

              {selected.status === 'NEW' && (
                <button
                  type="button"
                  className="pressable"
                  onClick={() => {
                    updateLawyerRequestStatus(selected.id, 'REVIEWING')
                    toast.success('Request marked as reviewing')
                  }}
                  style={{
                    alignSelf: 'flex-start',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    minHeight: 34,
                    padding: '0 12px',
                    borderRadius: 999,
                    border: '1px solid var(--line)',
                    background: 'transparent',
                    color: 'var(--muted)',
                    fontSize: 11.5,
                    cursor: 'pointer',
                  }}
                >
                  <Clock3 size={12} /> Mark as reviewing
                </button>
              )}

              <div>
                <div
                  style={{
                    fontSize: 10.5,
                    letterSpacing: '0.08em',
                    color: 'var(--muted-dim)',
                    marginBottom: 8,
                  }}
                >
                  GUIDANCE PANEL LAWYERS · {recommended.length}
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    maxHeight: 210,
                    overflowY: 'auto',
                  }}
                >
                  {recommended.map((adv) => {
                    const active = picked.includes(adv.id)
                    return (
                      <button
                        key={adv.id}
                        type="button"
                        className="pressable"
                        onClick={() => toggleAdvocate(adv.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          textAlign: 'left',
                          padding: '8px 10px',
                          borderRadius: 9,
                          border: '1px solid ' + (active ? 'var(--line-lime)' : 'var(--line-subtle)'),
                          background: active ? 'rgba(215,243,106,0.06)' : 'transparent',
                          cursor: 'pointer',
                        }}
                      >
                        <span
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: 5,
                            border: '1px solid ' + (active ? 'var(--lime)' : 'var(--line)'),
                            background: active ? 'var(--lime)' : 'transparent',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {active && <Check size={12} color="var(--lime-ink)" />}
                        </span>
                        <span style={{ minWidth: 0, flex: 1 }}>
                          <span style={{ display: 'block', fontSize: 12.5, color: 'var(--ink)', fontWeight: 600 }}>
                            {adv.name}
                          </span>
                          <span style={{ display: 'block', fontSize: 11, color: 'var(--muted-dim)' }}>
                            {adv.practiceArea} · {adv.city} · {adv.fee}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Internal note for the routing (optional)"
                rows={2}
                style={{
                  width: '100%',
                  resize: 'vertical',
                  padding: 10,
                  borderRadius: 9,
                  border: '1px solid var(--line-subtle)',
                  background: 'var(--bg-elevated)',
                  color: 'var(--ink)',
                  fontSize: 12,
                  outline: 'none',
                }}
              />

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: 11.5, color: 'var(--muted-dim)' }}>
                  {selected.status === 'ROUTED'
                    ? `Already routed to ${selected.assignedAdvocateIds.length} lawyer${selected.assignedAdvocateIds.length > 1 ? 's' : ''} — you can update the assignment.`
                    : 'Select one or more lawyers, then route them to this case.'}
                </span>
                <button
                  type="button"
                  className="pressable"
                  onClick={route}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    minHeight: 38,
                    padding: '0 14px',
                    borderRadius: 999,
                    border: 'none',
                    background: 'var(--lime)',
                    color: 'var(--lime-ink)',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Route to case <ArrowRight size={13} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div style={{ borderTop: '1px solid var(--line-subtle)', paddingTop: 14 }}>
        <div
          style={{
            fontSize: 10.5,
            letterSpacing: '0.08em',
            color: 'var(--muted-dim)',
            marginBottom: 8,
          }}
        >
          ALL GUIDANCE PANEL LAWYERS · {ADVOCATES_LIST.length}
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 6,
          }}
        >
          {ADVOCATES_LIST.map((adv) => (
            <div
              key={adv.id}
              style={{
                padding: '8px 10px',
                borderRadius: 9,
                border: '1px solid var(--line-subtle)',
                background: 'var(--bg-elevated)',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink)' }}>
                {adv.name}
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--muted-dim)', marginTop: 2 }}>
                {adv.practiceArea} · {adv.city}
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 2 }}>
                {adv.fee} · {adv.availableThisWeek ? 'Available this week' : 'On request'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
