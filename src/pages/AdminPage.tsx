import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock3,
  Database,
  FileText,
  FolderOpen,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  UserRoundPlus,
  Users,
  Zap,
} from 'lucide-react'
import { listAccounts, useAuth } from '../lib/auth'
import { getWakilModeLabel } from '../lib/chatApi'
import { ADVOCATES_LIST } from '../data/mockData'
import { BrandMark } from '../components/BrandMark'
import { AmbientBackdrop } from '../components/AmbientBackdrop'
import { LawyerRequestPanel } from '../components/admin/LawyerRequestPanel'
import { LawyerApplicationPanel } from '../components/admin/LawyerApplicationPanel'
import '../styles/app.css'

const CARD: React.CSSProperties = {
  background: 'var(--surface-card)',
  border: '1px solid var(--line-subtle)',
  borderRadius: 16,
  padding: 18,
}

const TITLE: React.CSSProperties = {
  fontFamily: 'var(--font-serif)',
  fontSize: 19,
  margin: 0,
}

const EYEBROW: React.CSSProperties = {
  fontSize: 10.5,
  fontWeight: 600,
  letterSpacing: '0.09em',
  textTransform: 'uppercase',
  color: 'var(--muted-dim)',
}

type Tab = 'overview' | 'lawyers' | 'requests' | 'accounts' | 'system'

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'lawyers', label: 'Lawyer signups' },
  { id: 'requests', label: 'Advocate requests' },
  { id: 'accounts', label: 'Accounts' },
  { id: 'system', label: 'System' },
]

function StatCard({
  icon: Icon,
  label,
  value,
  note,
  onClick,
}: {
  icon: React.ComponentType<{ size?: number; color?: string }>
  label: string
  value: string | number
  note: string
  onClick?: () => void
}) {
  const body = (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon size={14} color="var(--lime)" />
        <span style={EYEBROW}>{label}</span>
      </div>
      <div
        style={{
          fontFamily: 'var(--font-serif)',
          fontSize: 32,
          lineHeight: 1.15,
          color: 'var(--ink)',
          marginTop: 10,
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: 11.5, color: 'var(--muted-dim)', marginTop: 4 }}>{note}</div>
    </>
  )
  if (!onClick) return <div style={CARD}>{body}</div>
  return (
    <button
      type="button"
      className="pressable"
      onClick={onClick}
      style={{ ...CARD, textAlign: 'left', cursor: 'pointer', width: '100%' }}
    >
      {body}
    </button>
  )
}

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function SignupChart({
  data,
}: {
  data: { day: string; count: number }[]
}) {
  const max = Math.max(1, ...data.map((d) => d.count))
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        gap: 5,
        height: 128,
        marginTop: 12,
      }}
      role="img"
      aria-label={`Signups for the last ${data.length} days`}
    >
      {data.map((d) => {
        const height = Math.round((d.count / max) * 100)
        const label = new Date(`${d.day}T00:00:00Z`).toLocaleDateString(undefined, {
          day: 'numeric',
          month: 'short',
        })
        return (
          <div
            key={d.day}
            title={`${label}: ${d.count} signup${d.count === 1 ? '' : 's'}`}
            style={{
              flex: 1,
              minWidth: 6,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 5,
              height: '100%',
            }}
          >
            <span style={{ fontSize: 9, color: 'var(--muted-dim)' }}>
              {d.count > 0 ? d.count : ''}
            </span>
            <div
              style={{
                width: '100%',
                height: `${Math.max(3, height)}%`,
                borderRadius: 4,
                background:
                  d.count > 0
                    ? 'linear-gradient(180deg, var(--lime), rgba(215,243,106,0.35))'
                    : 'rgba(244,241,232,0.08)',
                transition: 'height 0.4s ease',
              }}
            />
            <span style={{ fontSize: 8.5, color: 'var(--muted-dim)' }}>
              {d.day.slice(8)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function BarRow({
  label,
  value,
  max,
  color = 'var(--lime)',
}: {
  label: string
  value: number
  max: number
  color?: string
}) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
      <span
        style={{
          width: 132,
          flexShrink: 0,
          color: 'var(--muted)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {label}
      </span>
      <span
        style={{
          flex: 1,
          height: 7,
          borderRadius: 999,
          background: 'rgba(244,241,232,0.07)',
          overflow: 'hidden',
        }}
      >
        <span
          style={{
            display: 'block',
            height: '100%',
            width: `${pct}%`,
            borderRadius: 999,
            background: color,
            transition: 'width 0.4s ease',
          }}
        />
      </span>
      <span
        style={{
          width: 26,
          textAlign: 'right',
          color: 'var(--ink)',
          fontWeight: 600,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </span>
    </div>
  )
}

export function AdminPage() {
  const navigate = useNavigate()
  const {
    user,
    isAdmin,
    cases,
    selectedModel,
    lawyerRequests,
    lawyerApplications,
    refreshLawyerApplications,
    cloudStatus,
    logout,
  } = useAuth()
  const [accounts, setAccounts] = useState(() => listAccounts())
  const [refreshedAt, setRefreshedAt] = useState(() => new Date())
  const [tab, setTab] = useState<Tab>('overview')
  const [accountQuery, setAccountQuery] = useState('')
  const [accountRole, setAccountRole] = useState<'ALL' | 'admin' | 'user'>('ALL')

  const stats = useMemo(() => {
    const messages = cases.reduce((sum, c) => sum + c.messages.length, 0)
    const documents = cases.reduce((sum, c) => sum + c.documents.length, 0)
    const open = cases.filter((c) => c.status === 'OPEN').length
    return { messages, documents, open }
  }, [cases])

  const requestCounts = useMemo(() => {
    return {
      NEW: lawyerRequests.filter((r) => r.status === 'NEW').length,
      REVIEWING: lawyerRequests.filter((r) => r.status === 'REVIEWING').length,
      ROUTED: lawyerRequests.filter((r) => r.status === 'ROUTED').length,
    }
  }, [lawyerRequests])

  const applicationCounts = useMemo(() => {
    const base = { NEW: 0, REVIEWING: 0, APPROVED: 0, REJECTED: 0 }
    lawyerApplications.forEach((a) => {
      base[a.status] += 1
    })
    return base
  }, [lawyerApplications])

  const signupSeries = useMemo(() => {
    const days: { day: string; count: number }[] = []
    const today = new Date()
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      days.push({ day: dayKey(d), count: 0 })
    }
    const bump = (iso?: string) => {
      if (!iso) return
      const key = iso.slice(0, 10)
      const row = days.find((d) => d.day === key)
      if (row) row.count += 1
    }
    accounts.forEach((a) => bump(a.createdAt))
    lawyerApplications.forEach((a) => bump(a.createdAt))
    return days
  }, [accounts, lawyerApplications])

  const practiceMix = useMemo(() => {
    const map = new Map<string, number>()
    lawyerApplications.forEach((a) => {
      map.set(a.practiceArea, (map.get(a.practiceArea) || 0) + 1)
    })
    cases.forEach((c) => {
      map.set(c.matter, (map.get(c.matter) || 0) + 1)
    })
    return [...map.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)
  }, [lawyerApplications, cases])

  const recentActivity = useMemo(() => {
    type Row = { id: string; at: string; kind: string; title: string; detail: string }
    const rows: Row[] = []
    lawyerApplications.slice(0, 6).forEach((a) =>
      rows.push({
        id: `app-${a.id}`,
        at: a.createdAt,
        kind: 'Lawyer signup',
        title: a.fullName,
        detail: `${a.practiceArea} · ${a.city}`,
      })
    )
    lawyerRequests.slice(0, 6).forEach((r) =>
      rows.push({
        id: `req-${r.id}`,
        at: r.createdAt,
        kind: 'Advocate request',
        title: r.caseTitle,
        detail: `${r.userName} · ${r.status}`,
      })
    )
    cases.slice(0, 4).forEach((c) =>
      rows.push({
        id: `case-${c.id}`,
        at: '',
        kind: 'Case file',
        title: c.title,
        detail: `${c.city} · ${c.messages.length} messages`,
      })
    )
    return rows.sort((a, b) => (b.at || '').localeCompare(a.at || '')).slice(0, 8)
  }, [lawyerApplications, lawyerRequests, cases])

  const attention = useMemo(() => {
    const rows: {
      key: string
      count: number
      title: string
      detail: string
      tab: Tab
      cta: string
    }[] = [
      {
        key: 'apps',
        count: applicationCounts.NEW,
        title: 'New lawyer applications',
        detail: 'Verify enrolment and approve or reject each application.',
        tab: 'lawyers',
        cta: 'Review signups',
      },
      {
        key: 'req-new',
        count: requestCounts.NEW,
        title: 'New advocate requests',
        detail: 'A user asked for a lawyer in chat. Route it to the right advocate.',
        tab: 'requests',
        cta: 'Route requests',
      },
      {
        key: 'req-review',
        count: requestCounts.REVIEWING,
        title: 'Requests in review',
        detail: 'These are part-way through routing and still need an advocate.',
        tab: 'requests',
        cta: 'Finish routing',
      },
      {
        key: 'cloud',
        count: cloudStatus === 'online' ? 0 : 1,
        title: 'Database connection',
        detail:
          cloudStatus === 'online'
            ? 'Supabase is reachable. Signups and review actions are saved there.'
            : 'Supabase is not reachable. New signups are kept in this browser only.',
        tab: 'system',
        cta: 'Check status',
      },
    ]
    return rows
  }, [applicationCounts, requestCounts, cloudStatus])

  if (!isAdmin) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          background: 'var(--bg)',
          color: 'var(--ink)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <div style={{ ...CARD, maxWidth: 420, textAlign: 'center' }}>
          <ShieldCheck size={22} color="var(--lime)" />
          <h1 style={{ ...TITLE, fontSize: 24, margin: '14px 0 8px' }}>
            Admin access required
          </h1>
          <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--muted)', margin: 0 }}>
            Sign in with the admin account to open this dashboard.
          </p>
          <Link
            to="/login?next=/admin"
            className="pressable"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              marginTop: 20,
              minHeight: 42,
              padding: '0 20px',
              borderRadius: 999,
              background: 'var(--lime)',
              color: 'var(--lime-ink)',
              fontWeight: 600,
              fontSize: 13,
              textDecoration: 'none',
            }}
          >
            Go to admin sign in
          </Link>
        </div>
      </div>
    )
  }

  async function refresh() {
    setAccounts(listAccounts())
    setRefreshedAt(new Date())
    await refreshLawyerApplications()
  }

  function signOut() {
    logout()
    navigate('/login', { replace: true })
  }

  const visibleAccounts = accounts.filter((a) => {
    if (accountRole !== 'ALL' && (a.role || 'user') !== accountRole) return false
    const q = accountQuery.trim().toLowerCase()
    if (!q) return true
    return `${a.name} ${a.email} ${a.city} ${a.plan}`.toLowerCase().includes(q)
  })

  const totalSignups = lawyerApplications.length + accounts.length
  const conversion =
    accounts.length > 0
      ? Math.round((lawyerApplications.length / accounts.length) * 100)
      : 0

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', color: 'var(--ink)' }}>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <AmbientBackdrop variant="workspace" />
      <main
        id="main-content"
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: 1180,
          margin: '0 auto',
          padding: '22px 24px 64px',
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <BrandMark to="/" size={18} />
            <span style={{ width: 1, height: 22, background: 'var(--line)' }} />
            <Link
              to="/app"
              className="pressable"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                color: 'var(--muted)',
                textDecoration: 'none',
              }}
            >
              <ArrowLeft size={14} /> Workspace
            </Link>
            <Link
              to="/advocates/join"
              className="pressable"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                color: 'var(--muted)',
                textDecoration: 'none',
              }}
            >
              <UserRoundPlus size={13} /> Lawyer signup page
            </Link>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11, color: 'var(--muted-dim)' }}>
              Refreshed {refreshedAt.toLocaleTimeString()}
            </span>
            <button
              type="button"
              className="pressable"
              onClick={() => void refresh()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                minHeight: 38,
                padding: '0 14px',
                borderRadius: 999,
                border: '1px solid var(--line)',
                background: 'var(--surface-card)',
                color: 'var(--muted)',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={13} /> Refresh
            </button>
            <button
              type="button"
              className="pressable"
              onClick={signOut}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                minHeight: 38,
                padding: '0 14px',
                borderRadius: 999,
                border: 'none',
                background: 'var(--ink)',
                color: 'var(--lime-ink)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <LogOut size={13} /> Sign out
            </button>
          </div>
        </header>

        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <ShieldCheck size={17} color="var(--lime)" />
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  letterSpacing: '0.1em',
                  color: 'var(--lime)',
                }}
              >
                ADMIN CONTROL · {totalSignups} SIGNUPS IN VIEW
              </span>
            </div>
            <h1
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 'clamp(26px, 3.6vw, 36px)',
                lineHeight: 1.15,
                margin: '8px 0 4px',
                fontWeight: 400,
              }}
            >
              Good to see you, {user?.name || 'Admin'}.
            </h1>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.6 }}>
              Live view of signups, lawyer applications, advocate routing and platform
              activity. Lawyer signups and their review status are stored in Supabase.
            </p>
          </div>
          <span
            className="chip"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: cloudStatus === 'online' ? 'var(--lime)' : 'var(--amber)',
              borderColor:
                cloudStatus === 'online' ? 'var(--line-lime)' : 'var(--line)',
            }}
          >
            <Database size={11} />
            {cloudStatus === 'online'
              ? 'Supabase connected'
              : cloudStatus === 'checking'
              ? 'Checking database…'
              : 'Database offline'}
          </span>
        </div>

        <nav
          aria-label="Admin sections"
          style={{
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
            borderBottom: '1px solid var(--line-subtle)',
            paddingBottom: 10,
          }}
        >
          {TABS.map((item) => {
            const active = tab === item.id
            const badge =
              item.id === 'lawyers'
                ? applicationCounts.NEW
                : item.id === 'requests'
                ? requestCounts.NEW
                : 0
            return (
              <button
                key={item.id}
                type="button"
                className="pressable"
                onClick={() => setTab(item.id)}
                aria-current={active ? 'page' : undefined}
                style={{
                  minHeight: 34,
                  padding: '0 13px',
                  borderRadius: 999,
                  border: '1px solid ' + (active ? 'var(--line-lime)' : 'transparent'),
                  background: active ? 'rgba(215,243,106,0.08)' : 'transparent',
                  color: active ? 'var(--lime)' : 'var(--muted)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {item.label}
                {badge > 0 && (
                  <span
                    style={{
                      minWidth: 16,
                      height: 16,
                      borderRadius: 999,
                      background: active ? 'var(--lime)' : 'rgba(215,243,106,0.2)',
                      color: active ? 'var(--lime-ink)' : 'var(--lime)',
                      fontSize: 9.5,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 4px',
                    }}
                  >
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {tab === 'overview' && (
          <>
            <section
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(178px, 1fr))',
                gap: 12,
              }}
              aria-label="Key metrics"
            >
              <StatCard
                icon={UserRoundPlus}
                label="Lawyer signups"
                value={lawyerApplications.length}
                note={`${applicationCounts.NEW} new · ${applicationCounts.APPROVED} approved`}
                onClick={() => setTab('lawyers')}
              />
              <StatCard
                icon={Users}
                label="Advocate requests"
                value={lawyerRequests.length}
                note={`${requestCounts.NEW} new · ${requestCounts.ROUTED} routed`}
                onClick={() => setTab('requests')}
              />
              <StatCard
                icon={Users}
                label="Accounts"
                value={accounts.length}
                note={`${accounts.filter((a) => a.role === 'admin').length} admin · ${
                  accounts.filter((a) => a.role !== 'admin').length
                } regular`}
                onClick={() => setTab('accounts')}
              />
              <StatCard
                icon={FolderOpen}
                label="Case files"
                value={cases.length}
                note={`${stats.open} open · ${cases.length - stats.open} draft`}
              />
              <StatCard
                icon={MessageSquare}
                label="Messages"
                value={stats.messages}
                note="Across all case threads"
              />
              <StatCard
                icon={FileText}
                label="Documents"
                value={stats.documents}
                note="Attached to case files"
              />
            </section>

            <section
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1.25fr) minmax(0, 1fr)',
                gap: 12,
              }}
              className="admin-two-col"
            >
              <div style={CARD}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <BarChart3 size={14} color="var(--lime)" />
                    <h2 style={TITLE}>Signups, last 14 days</h2>
                  </div>
                  <span style={{ fontSize: 11.5, color: 'var(--muted-dim)' }}>
                    {signupSeries.reduce((s, d) => s + d.count, 0)} total
                  </span>
                </div>
                <SignupChart data={signupSeries} />
                <div
                  style={{
                    display: 'flex',
                    gap: 18,
                    marginTop: 12,
                    fontSize: 11.5,
                    color: 'var(--muted-dim)',
                    flexWrap: 'wrap',
                  }}
                >
                  <span>
                    Accounts <strong style={{ color: 'var(--ink)' }}>{accounts.length}</strong>
                  </span>
                  <span>
                    Lawyer applications{' '}
                    <strong style={{ color: 'var(--ink)' }}>{lawyerApplications.length}</strong>
                  </span>
                  <span>
                    Apps per 100 accounts{' '}
                    <strong style={{ color: 'var(--ink)' }}>{conversion}</strong>
                  </span>
                </div>
              </div>

              <div style={CARD}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Activity size={14} color="var(--lime)" />
                  <h2 style={TITLE}>Advocate request pipeline</h2>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
                  <BarRow
                    label="New"
                    value={requestCounts.NEW}
                    max={Math.max(1, lawyerRequests.length)}
                  />
                  <BarRow
                    label="Reviewing"
                    value={requestCounts.REVIEWING}
                    max={Math.max(1, lawyerRequests.length)}
                    color="var(--amber)"
                  />
                  <BarRow
                    label="Routed"
                    value={requestCounts.ROUTED}
                    max={Math.max(1, lawyerRequests.length)}
                    color="#8ce0a2"
                  />
                </div>
                <div style={{ ...EYEBROW, marginTop: 18 }}>LAWYER APPLICATIONS</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
                  <BarRow
                    label="New"
                    value={applicationCounts.NEW}
                    max={Math.max(1, lawyerApplications.length)}
                  />
                  <BarRow
                    label="Reviewing"
                    value={applicationCounts.REVIEWING}
                    max={Math.max(1, lawyerApplications.length)}
                    color="var(--amber)"
                  />
                  <BarRow
                    label="Approved"
                    value={applicationCounts.APPROVED}
                    max={Math.max(1, lawyerApplications.length)}
                    color="#8ce0a2"
                  />
                  <BarRow
                    label="Rejected"
                    value={applicationCounts.REJECTED}
                    max={Math.max(1, lawyerApplications.length)}
                    color="var(--coral)"
                  />
                </div>
              </div>
            </section>

            <section
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
                gap: 12,
              }}
              className="admin-two-col"
            >
              <div style={CARD}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={14} color="var(--amber)" />
                  <h2 style={TITLE}>Needs attention</h2>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    marginTop: 12,
                  }}
                >
                  {attention.map((row) => {
                    const ok = row.count === 0
                    return (
                      <div
                        key={row.key}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '10px 12px',
                          borderRadius: 11,
                          border:
                            '1px solid ' + (ok ? 'var(--line-subtle)' : 'var(--line)'),
                          background: ok ? 'transparent' : 'var(--bg-elevated)',
                        }}
                      >
                        <span
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 999,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 10.5,
                            fontWeight: 700,
                            flexShrink: 0,
                            background: ok
                              ? 'rgba(140,224,162,0.14)'
                              : 'rgba(215,243,106,0.16)',
                            color: ok ? '#8ce0a2' : 'var(--lime)',
                          }}
                        >
                          {ok ? <CheckCircle2 size={12} /> : row.count}
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12.5, fontWeight: 600 }}>{row.title}</div>
                          <div
                            style={{
                              fontSize: 11.5,
                              color: 'var(--muted-dim)',
                              lineHeight: 1.45,
                            }}
                          >
                            {row.detail}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="pressable"
                          onClick={() => setTab(row.tab)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            minHeight: 30,
                            padding: '0 10px',
                            borderRadius: 999,
                            border: '1px solid var(--line)',
                            background: 'transparent',
                            color: 'var(--muted)',
                            fontSize: 11,
                            cursor: 'pointer',
                            flexShrink: 0,
                          }}
                        >
                          {row.cta} <ArrowRight size={11} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div style={CARD}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Sparkles size={14} color="var(--lime)" />
                  <h2 style={TITLE}>Practice area mix</h2>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    marginTop: 14,
                  }}
                >
                  {practiceMix.length === 0 ? (
                    <span style={{ fontSize: 12, color: 'var(--muted-dim)' }}>
                      No applications or cases yet.
                    </span>
                  ) : (
                    practiceMix.map((row) => (
                      <BarRow
                        key={row.label}
                        label={row.label}
                        value={row.value}
                        max={Math.max(1, ...practiceMix.map((r) => r.value))}
                      />
                    ))
                  )}
                </div>
              </div>
            </section>

            <section style={CARD}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  marginBottom: 6,
                  flexWrap: 'wrap',
                }}
              >
                <h2 style={TITLE}>Recent activity</h2>
                <Link
                  to="/advocates/join"
                  style={{ fontSize: 12, color: 'var(--lime)', textDecoration: 'none' }}
                >
                  Open lawyer signup page →
                </Link>
              </div>
              {recentActivity.length === 0 ? (
                <p style={{ fontSize: 12.5, color: 'var(--muted-dim)', margin: '10px 0 0' }}>
                  Activity appears here after the first signup or chat.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {recentActivity.map((row) => (
                    <div
                      key={row.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '10px 0',
                        borderTop: '1px solid var(--line-subtle)',
                      }}
                    >
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          letterSpacing: '0.05em',
                          color: 'var(--muted-dim)',
                          width: 118,
                          flexShrink: 0,
                          textTransform: 'uppercase',
                        }}
                      >
                        {row.kind}
                      </span>
                      <span
                        style={{
                          fontSize: 12.5,
                          color: 'var(--ink)',
                          fontWeight: 500,
                          flex: 1,
                          minWidth: 0,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {row.title}
                      </span>
                      <span style={{ fontSize: 11.5, color: 'var(--muted-dim)' }}>
                        {row.detail}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'lawyers' && <LawyerApplicationPanel />}

        {tab === 'requests' && <LawyerRequestPanel />}

        {tab === 'accounts' && (
          <section style={CARD}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 14,
                flexWrap: 'wrap',
              }}
            >
              <h2 style={TITLE}>Registered accounts</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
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
                    value={accountQuery}
                    onChange={(e) => setAccountQuery(e.target.value)}
                    placeholder="Search accounts"
                    aria-label="Search accounts"
                    style={{
                      width: 160,
                      border: 'none',
                      outline: 'none',
                      background: 'transparent',
                      color: 'var(--ink)',
                      fontSize: 12,
                    }}
                  />
                </label>
                {(['ALL', 'admin', 'user'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className="pressable"
                    onClick={() => setAccountRole(r)}
                    aria-pressed={accountRole === r}
                    style={{
                      minHeight: 32,
                      padding: '0 11px',
                      borderRadius: 999,
                      border:
                        '1px solid ' +
                        (accountRole === r ? 'var(--line-lime)' : 'var(--line)'),
                      background:
                        accountRole === r ? 'rgba(215,243,106,0.08)' : 'transparent',
                      color: accountRole === r ? 'var(--lime)' : 'var(--muted)',
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {r === 'ALL' ? 'All' : r === 'admin' ? 'Admins' : 'Users'}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--muted-dim)' }}>
                    {['Name', 'Email', 'City', 'Role', 'Plan', 'Joined'].map((h) => (
                      <th
                        key={h}
                        style={{
                          fontWeight: 600,
                          fontSize: 10.5,
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                          padding: '0 10px 10px 0',
                          borderBottom: '1px solid var(--line-subtle)',
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleAccounts.map((a) => (
                    <tr key={a.email}>
                      <td style={{ padding: '11px 10px 11px 0', color: 'var(--ink)', borderBottom: '1px solid var(--line-subtle)' }}>
                        {a.name}
                      </td>
                      <td style={{ padding: '11px 10px 11px 0', color: 'var(--muted)', borderBottom: '1px solid var(--line-subtle)' }}>
                        {a.email}
                      </td>
                      <td style={{ padding: '11px 10px 11px 0', color: 'var(--muted-dim)', borderBottom: '1px solid var(--line-subtle)' }}>
                        {a.city}
                      </td>
                      <td style={{ padding: '11px 10px 11px 0', borderBottom: '1px solid var(--line-subtle)' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 8px',
                            borderRadius: 999,
                            fontSize: 10.5,
                            fontWeight: 600,
                            border:
                              '1px solid ' +
                              (a.role === 'admin' ? 'var(--line-lime)' : 'var(--line)'),
                            color: a.role === 'admin' ? 'var(--lime)' : 'var(--muted)',
                            background:
                              a.role === 'admin'
                                ? 'rgba(215,243,106,0.08)'
                                : 'transparent',
                          }}
                        >
                          {a.role === 'admin' ? 'Admin' : 'User'}
                        </span>
                      </td>
                      <td style={{ padding: '11px 10px 11px 0', color: 'var(--muted-dim)', borderBottom: '1px solid var(--line-subtle)' }}>
                        {a.plan}
                      </td>
                      <td style={{ padding: '11px 10px 11px 0', color: 'var(--muted-dim)', borderBottom: '1px solid var(--line-subtle)' }}>
                        {a.createdAt ? new Date(a.createdAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {visibleAccounts.length === 0 && (
                <p style={{ fontSize: 12.5, color: 'var(--muted-dim)' }}>
                  No account matches this search.
                </p>
              )}
            </div>
          </section>
        )}

        {tab === 'system' && (
          <section
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
              gap: 12,
            }}
            className="admin-two-col"
          >
            <div style={CARD}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Database size={14} color="var(--lime)" />
                <h2 style={TITLE}>Connections</h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
                {[
                  {
                    label: 'Supabase database',
                    value:
                      cloudStatus === 'online'
                        ? 'Connected · lawyer_applications'
                        : cloudStatus === 'checking'
                        ? 'Checking…'
                        : 'Offline · local copy only',
                    ok: cloudStatus === 'online',
                  },
                  { label: 'Chat proxy', value: '/api/llm/chat/completions', ok: true },
                  { label: 'Voice model', value: 'Cartesia Sonic 3.6', ok: true },
                  { label: 'Speech to text', value: 'Cartesia ink-whisper', ok: true },
                  { label: 'Text to speech', value: 'Cartesia TTS bytes', ok: true },
                ].map((row) => (
                  <div
                    key={row.label}
                    style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}
                  >
                    <span style={{ color: 'var(--muted)' }}>{row.label}</span>
                    <strong
                      style={{
                        color: row.ok ? 'var(--ink)' : 'var(--amber)',
                        fontWeight: 600,
                        textAlign: 'right',
                      }}
                    >
                      {row.value}
                    </strong>
                  </div>
                ))}
              </div>
            </div>

            <div style={CARD}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Zap size={14} color="var(--lime)" />
                <h2 style={TITLE}>Response settings</h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ color: 'var(--muted)' }}>Default Wakil mode</span>
                  <strong>{getWakilModeLabel(selectedModel)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ color: 'var(--muted)' }}>Voice reply mode</span>
                  <strong>Wakil (quick)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ color: 'var(--muted)' }}>Panel advocates</span>
                  <strong>{ADVOCATES_LIST.length} sample profiles</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ color: 'var(--muted)' }}>Voice interruption</span>
                  <strong>Hands-free barge-in on</strong>
                </div>
              </div>
            </div>

            <div style={{ ...CARD, gridColumn: '1 / -1' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Clock3 size={14} color="var(--lime)" />
                <h2 style={TITLE}>Latency safeguards</h2>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                  gap: 8,
                }}
              >
                {[
                  'Chat stream idle timeout → 15s, total 55s',
                  'Voice reply timeout → 4.5s, total 25s',
                  'TTS timeout → 8s, then browser voice',
                  'Streamed tokens batched per frame',
                  'Offline signups are kept in this browser copy',
                ].map((text) => (
                  <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CheckCircle2 size={13} color="var(--lime)" />
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}>{text}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <style>{`
        @media (max-width: 900px) {
          .admin-two-col { grid-template-columns: 1fr !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          .admin-two-col * { transition: none !important; }
        }
      `}</style>
    </div>
  )
}

export default AdminPage
