import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import {
  BadgeCheck,
  ChevronDown,
  Copy,
  Database,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  UserRoundPlus,
} from 'lucide-react'
import { useAuth } from '../../lib/auth'
import {
  APPLICATION_STATUS_LABEL,
  LawyerApplication,
  LawyerApplicationStatus,
} from '../../lib/lawyerApplications'


const STATUS_COLOR: Record<LawyerApplicationStatus, string> = {
  NEW: 'var(--lime)',
  REVIEWING: 'var(--amber)',
  APPROVED: '#8ce0a2',
  REJECTED: 'var(--coral)',
}

function timeAgo(iso: string): string {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return 'Unknown date'
  const mins = Math.round((Date.now() - then) / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} d ago`
  return new Date(iso).toLocaleDateString()
}

export function LawyerApplicationPanel() {
  const {
    lawyerApplications,
    updateLawyerApplicationStatus,
    refreshLawyerApplications,
    cloudStatus,
  } = useAuth()
  const [filter, setFilter] = useState<'ALL' | LawyerApplicationStatus>('ALL')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const counts = useMemo(() => {
    const base: Record<LawyerApplicationStatus, number> = {
      NEW: 0,
      REVIEWING: 0,
      APPROVED: 0,
      REJECTED: 0,
    }
    lawyerApplications.forEach((a) => {
      base[a.status] += 1
    })
    return base
  }, [lawyerApplications])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return lawyerApplications.filter((a) => {
      if (filter !== 'ALL' && a.status !== filter) return false
      if (!q) return true
      return `${a.fullName} ${a.email} ${a.city} ${a.practiceArea} ${a.barCouncilId}`
        .toLowerCase()
        .includes(q)
    })
  }, [lawyerApplications, filter, query])

  async function refresh() {
    setRefreshing(true)
    await refreshLawyerApplications()
    setRefreshing(false)
    toast.success('Applications refreshed')
  }

  function applyStatus(app: LawyerApplication, status: LawyerApplicationStatus) {
    updateLawyerApplicationStatus(app.id, status, note.trim() || undefined)
    setNote('')
    toast.success(
      `${app.fullName} marked ${APPLICATION_STATUS_LABEL[status].toLowerCase()}`
    )
  }

  function copyContact(app: LawyerApplication) {
    const text = `${app.fullName} · ${app.email} · ${app.phone} · Bar ${app.barCouncilId}`
    navigator.clipboard
      ?.writeText(text)
      .then(() => toast.success('Contact copied'))
      .catch(() => toast.error('Could not copy contact'))
  }

  return (
    <section
      style={{
        background: 'var(--surface-card)',
        border: '1px solid var(--line-subtle)',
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
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <UserRoundPlus size={16} color="var(--lime)" />
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 20, margin: 0 }}>
            Lawyer signups
          </h2>
          <span className="chip">{lawyerApplications.length}</span>
          <span
            className="chip"
            title="Live Supabase database connection"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              color: cloudStatus === 'online' ? 'var(--lime)' : 'var(--muted-dim)',
              borderColor:
                cloudStatus === 'online' ? 'var(--line-lime)' : 'var(--line-subtle)',
            }}
          >
            <Database size={10} />
            {cloudStatus === 'online'
              ? 'Database live'
              : cloudStatus === 'checking'
              ? 'Checking…'
              : 'Offline copy'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              height: 34,
              padding: '0 10px',
              borderRadius: 999,
              border: '1px solid var(--line)',
              background: 'var(--bg-elevated)',
            }}
          >
            <Search size={12} color="var(--muted-dim)" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, city, Bar no."
              aria-label="Search lawyer applications"
              style={{
                width: 180,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: 'var(--ink)',
                fontSize: 12,
              }}
            />
          </label>
          <button
            type="button"
            className="pressable"
            onClick={refresh}
            disabled={refreshing}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              height: 34,
              padding: '0 12px',
              borderRadius: 999,
              border: '1px solid var(--line)',
              background: 'transparent',
              color: 'var(--muted)',
              fontSize: 11.5,
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={11} className={refreshing ? 'spin-slow' : undefined} />
            Sync
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {(['ALL', 'NEW', 'REVIEWING', 'APPROVED', 'REJECTED'] as const).map((f) => (
          <button
            key={f}
            type="button"
            className="pressable"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            style={{
              minHeight: 32,
              padding: '0 11px',
              borderRadius: 999,
              border: '1px solid ' + (filter === f ? 'var(--line-lime)' : 'var(--line)'),
              background:
                filter === f ? 'rgba(215,243,106,0.08)' : 'transparent',
              color: filter === f ? 'var(--lime)' : 'var(--muted)',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {f === 'ALL'
              ? `All ${lawyerApplications.length}`
              : `${APPLICATION_STATUS_LABEL[f]} ${counts[f]}`}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div
          style={{
            padding: '30px 16px',
            textAlign: 'center',
            border: '1px dashed var(--line)',
            borderRadius: 12,
            color: 'var(--muted-dim)',
            fontSize: 12.5,
            lineHeight: 1.6,
          }}
        >
          {lawyerApplications.length === 0 ? (
            <>
              No lawyer has applied yet. Share the public signup page with advocates.{' '}
              <Link to="/advocates/join" style={{ color: 'var(--lime)' }}>
                Open the signup page →
              </Link>
            </>
          ) : (
            'No application matches this filter.'
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {visible.map((app) => {
            const expanded = openId === app.id
            return (
              <div
                key={app.id}
                style={{
                  borderRadius: 12,
                  border:
                    '1px solid ' +
                    (expanded ? 'var(--line-lime)' : 'var(--line-subtle)'),
                  background: 'var(--bg-elevated)',
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  className="pressable"
                  onClick={() => {
                    setOpenId(expanded ? null : app.id)
                    setNote(app.note || '')
                  }}
                  aria-expanded={expanded}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '11px 13px',
                    background: 'transparent',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <span
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      background: 'rgba(215,243,106,0.12)',
                      color: 'var(--lime)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {app.fullName
                      .replace(/^Adv\.?\s*/i, '')
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <span
                      style={{
                        display: 'block',
                        fontSize: 13,
                        fontWeight: 600,
                        color: 'var(--ink)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {app.fullName}
                    </span>
                    <span style={{ display: 'block', fontSize: 11.5, color: 'var(--muted-dim)' }}>
                      {app.practiceArea} · {app.city} · {app.experienceYears} yrs · ₹
                      {app.feeAmount.toLocaleString('en-IN')}
                    </span>
                  </span>
                  <span style={{ fontSize: 10.5, color: 'var(--muted-dim)', flexShrink: 0 }}>
                    {timeAgo(app.createdAt)}
                  </span>
                  <span
                    style={{
                      padding: '3px 8px',
                      borderRadius: 999,
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      color: STATUS_COLOR[app.status],
                      border: '1px solid ' + STATUS_COLOR[app.status],
                      flexShrink: 0,
                    }}
                  >
                    {APPLICATION_STATUS_LABEL[app.status].toUpperCase()}
                  </span>
                  <ChevronDown
                    size={14}
                    color="var(--muted)"
                    style={{
                      transform: expanded ? 'rotate(180deg)' : 'none',
                      transition: 'transform 0.2s ease',
                      flexShrink: 0,
                    }}
                  />
                </button>

                {expanded && (
                  <div
                    style={{
                      padding: '4px 14px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                      borderTop: '1px solid var(--line-subtle)',
                    }}
                  >
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: 8,
                        fontSize: 12,
                        color: 'var(--muted)',
                        marginTop: 10,
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Mail size={12} /> {app.email}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Phone size={12} /> {app.phone || 'Not given'}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <BadgeCheck size={12} /> Bar {app.barCouncilId}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <MapPin size={12} /> {app.city}
                      </span>
                    </div>

                    <div
                      style={{
                        fontSize: 12.5,
                        lineHeight: 1.6,
                        color: 'var(--ink)',
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: 'var(--surface-card)',
                      }}
                    >
                      {app.bio}
                    </div>

                    <div style={{ fontSize: 11.5, color: 'var(--muted-dim)' }}>
                      Courts: {app.courts || 'Not given'} · Languages:{' '}
                      {app.languages || 'Not given'}
                      {app.synced ? ' · Saved in Supabase' : ' · Browser copy only'}
                    </div>

                    <input
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Internal review note (optional)"
                      style={{
                        height: 36,
                        borderRadius: 9,
                        border: '1px solid var(--line-subtle)',
                        background: 'var(--bg)',
                        color: 'var(--ink)',
                        padding: '0 10px',
                        fontSize: 12,
                        outline: 'none',
                      }}
                    />

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {(['REVIEWING', 'APPROVED', 'REJECTED'] as const).map((s) => (
                        <button
                          key={s}
                          type="button"
                          className="pressable"
                          onClick={() => applyStatus(app, s)}
                          disabled={app.status === s}
                          style={{
                            minHeight: 34,
                            padding: '0 13px',
                            borderRadius: 999,
                            border:
                              s === 'APPROVED'
                                ? 'none'
                                : '1px solid var(--line)',
                            background:
                              s === 'APPROVED'
                                ? 'var(--lime)'
                                : s === 'REJECTED'
                                ? 'transparent'
                                : 'var(--surface-hover)',
                            color:
                              s === 'APPROVED'
                                ? 'var(--lime-ink)'
                                : s === 'REJECTED'
                                ? 'var(--coral)'
                                : 'var(--ink)',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: app.status === s ? 'default' : 'pointer',
                            opacity: app.status === s ? 0.5 : 1,
                          }}
                        >
                          {s === 'APPROVED'
                            ? 'Approve for panel'
                            : s === 'REJECTED'
                            ? 'Reject'
                            : 'Mark reviewing'}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="pressable"
                        onClick={() => copyContact(app)}
                        style={{
                          minHeight: 34,
                          padding: '0 12px',
                          borderRadius: 999,
                          border: '1px solid var(--line)',
                          background: 'transparent',
                          color: 'var(--muted)',
                          fontSize: 12,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          cursor: 'pointer',
                        }}
                      >
                        <Copy size={11} /> Copy contact
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
