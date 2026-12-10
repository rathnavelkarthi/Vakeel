import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  FileText,
  FolderOpen,
  LogOut,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react'
import { listAccounts, useAuth } from '../lib/auth'
import { getWakilModeLabel } from '../lib/chatApi'
import { BrandMark } from '../components/BrandMark'
import { AmbientBackdrop } from '../components/AmbientBackdrop'
import { LawyerRequestPanel } from '../components/admin/LawyerRequestPanel'
import '../styles/app.css'

const CARD: React.CSSProperties = {
  background: 'var(--surface-card)',
  border: '1px solid var(--line-subtle)',
  borderRadius: 14,
  padding: 18,
}

function StatCard({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: React.ComponentType<{ size?: number; color?: string }>
  label: string
  value: string | number
  note: string
}) {
  return (
    <div style={CARD}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon size={14} color="var(--lime)" />
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 600,
            letterSpacing: '0.09em',
            textTransform: 'uppercase',
            color: 'var(--muted-dim)',
          }}
        >
          {label}
        </span>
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
      <div style={{ fontSize: 11.5, color: 'var(--muted-dim)', marginTop: 4 }}>
        {note}
      </div>
    </div>
  )
}

export function AdminPage() {
  const navigate = useNavigate()
  const { user, isAdmin, cases, selectedModel, lawyerRequests, logout } = useAuth()
  const [accounts, setAccounts] = useState(() => listAccounts())
  const [refreshedAt, setRefreshedAt] = useState(() => new Date())

  const stats = useMemo(() => {
    const messages = cases.reduce((sum, c) => sum + c.messages.length, 0)
    const documents = cases.reduce((sum, c) => sum + c.documents.length, 0)
    const open = cases.filter((c) => c.status === 'OPEN').length
    return { messages, documents, open }
  }, [cases])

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
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, margin: '14px 0 8px' }}>
            Admin access required
          </h1>
          <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--muted)', margin: 0 }}>
            Sign in with the temporary admin account to open this dashboard.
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

  function refresh() {
    setAccounts(listAccounts())
    setRefreshedAt(new Date())
  }

  function signOut() {
    logout()
    navigate('/login', { replace: true })
  }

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
          padding: '26px 24px 64px',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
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
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="pressable"
              onClick={refresh}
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

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={18} color="var(--lime)" />
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                letterSpacing: '0.1em',
                color: 'var(--lime)',
              }}
            >
              ADMIN CONTROL
            </span>
          </div>
          <h1
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 'clamp(28px, 4vw, 40px)',
              lineHeight: 1.15,
              margin: '10px 0 6px',
            }}
          >
            Good to see you, {user?.name || 'Admin'}.
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>
            Local preview overview of accounts, case files and response settings.
            Data lives in this browser only — no server-side admin API is connected.
          </p>
        </div>

        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 12,
          }}
          aria-label="Key metrics"
        >
          <StatCard
            icon={Users}
            label="Accounts"
            value={accounts.length}
            note={`${accounts.filter((a) => a.role === 'admin').length} admin · ${accounts.filter((a) => a.role !== 'admin').length} regular`}
          />
          <StatCard
            icon={FolderOpen}
            label="Case files"
            value={cases.length}
            note={`${stats.open} open · ${cases.length - stats.open} draft`}
          />
          <StatCard icon={MessageSquare} label="Messages" value={stats.messages} note="Across all case threads" />
          <StatCard icon={FileText} label="Documents" value={stats.documents} note="Attached to case files" />
          <StatCard
            icon={ShieldCheck}
            label="Advocate requests"
            value={lawyerRequests.length}
            note={`${lawyerRequests.filter((r) => r.status === 'NEW').length} new · ${lawyerRequests.filter((r) => r.status === 'ROUTED').length} routed`}
          />
        </section>

        <LawyerRequestPanel />

        <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: 12 }}>
          <div style={CARD}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 19, margin: 0 }}>
                Registered accounts
              </h2>
              <span style={{ fontSize: 11, color: 'var(--muted-dim)' }}>
                Refreshed {refreshedAt.toLocaleTimeString()}
              </span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--muted-dim)' }}>
                    {['Name', 'Email', 'Role', 'Plan'].map((h) => (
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
                  {accounts.map((a) => (
                    <tr key={a.email}>
                      <td style={{ padding: '11px 10px 11px 0', color: 'var(--ink)', borderBottom: '1px solid var(--line-subtle)' }}>
                        {a.name}
                      </td>
                      <td style={{ padding: '11px 10px 11px 0', color: 'var(--muted)', borderBottom: '1px solid var(--line-subtle)' }}>
                        {a.email}
                      </td>
                      <td style={{ padding: '11px 10px 11px 0', borderBottom: '1px solid var(--line-subtle)' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 8px',
                            borderRadius: 999,
                            fontSize: 10.5,
                            fontWeight: 600,
                            border: '1px solid ' + (a.role === 'admin' ? 'var(--line-lime)' : 'var(--line)'),
                            color: a.role === 'admin' ? 'var(--lime)' : 'var(--muted)',
                            background: a.role === 'admin' ? 'rgba(215,243,106,0.08)' : 'transparent',
                          }}
                        >
                          {a.role === 'admin' ? 'Admin' : 'User'}
                        </span>
                      </td>
                      <td style={{ padding: '11px 10px 11px 0', color: 'var(--muted-dim)', borderBottom: '1px solid var(--line-subtle)' }}>
                        {a.plan}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={CARD}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Zap size={14} color="var(--lime)" />
                <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 18, margin: 0 }}>
                  Response settings
                </h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ color: 'var(--muted)' }}>Default Wakil mode</span>
                  <strong style={{ color: 'var(--ink)' }}>{getWakilModeLabel(selectedModel)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ color: 'var(--muted)' }}>Voice reply mode</span>
                  <strong style={{ color: 'var(--ink)' }}>Wakil (quick)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ color: 'var(--muted)' }}>Text-to-speech</span>
                  <strong style={{ color: 'var(--ink)' }}>Cartesia Sonic 3.6</strong>
                </div>
              </div>
            </div>

            <div style={CARD}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Activity size={14} color="var(--lime)" />
                <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 18, margin: 0 }}>
                  Latency safeguards
                </h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {[
                  { icon: CheckCircle2, text: 'Chat reply timeout → backup API (8s)' },
                  { icon: CheckCircle2, text: 'Voice reply timeout → backup API (4.5s)' },
                  { icon: Clock3, text: 'TTS timeout → instant browser voice (6s)' },
                  { icon: CheckCircle2, text: 'Streamed tokens batched per frame' },
                ].map((row) => (
                  <div key={row.text} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <row.icon size={13} color="var(--lime)" />
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}>{row.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section style={CARD}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 19, margin: 0 }}>
              Recent case files
            </h2>
            <Link to="/app" style={{ fontSize: 12, color: 'var(--lime)', textDecoration: 'none' }}>
              Open workspace →
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {cases.slice(0, 8).map((c) => (
              <div
                key={c.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '10px 0',
                  borderTop: '1px solid var(--line-subtle)',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, color: 'var(--ink)', fontWeight: 500 }}>
                    {c.title}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--muted-dim)', marginTop: 2 }}>
                    {c.city} · {c.matter}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
                  <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    {c.messages.length} msgs · {c.documents.length} docs
                  </span>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 600,
                      color: c.status === 'OPEN' ? 'var(--lime)' : 'var(--muted-dim)',
                    }}
                  >
                    {c.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

export default AdminPage
