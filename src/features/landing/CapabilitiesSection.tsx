import { motion, useReducedMotion } from 'framer-motion'
import { AudioLines, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CAPABILITIES_LIST } from '../../data/mockData'
import { SPRING } from './landingMotion'

export default function CapabilitiesSection() {
  const reduced = useReducedMotion()
  const askTarget = '/app'

  return (
    <section id="capabilities" className="chambers-section">
      <div className="section-inner">
        <div className="paper-header-split" style={{ marginBottom: 44 }}>
          <div>
            <div className="chambers-eyebrow">WAKIL CAPABILITIES</div>
            <h2 className="editorial-h2">
              Built for preparation,{' '}
              <span className="accent-italic" style={{ color: 'var(--lime)' }}>
                not guesswork.
              </span>
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: 'var(--muted)', maxWidth: '42ch' }}>
            Every feature below is clearly marked Live when running in the workspace today, or
            Roadmap when still planned.
          </p>
        </div>

        <div className="dual-pillars" style={{ marginBottom: 44 }}>
          <motion.div
            className="pillar-panel pillar-panel-slate"
            style={{ backgroundImage: "url('/images/mineral-slate.jpg')" }}
            initial={reduced ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={SPRING}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 14 }}>
              <span className="status-badge--live">Live · Mic & text fallback</span>
              <h3 className="editorial-h2" style={{ fontSize: 'clamp(28px, 3vw, 36px)' }}>
                Speak with Wakil Voice
              </h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--muted)', maxWidth: '38ch' }}>
                Explain your dispute out loud in English or Tamil (தமிழ்). Every spoken
                turn saves straight into your written case thread, with typed input always
                available.
              </p>
              <Link to={askTarget} className="pillar-outline-btn">
                <AudioLines size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Open voice workspace</span>
              </Link>
            </div>

            <div className="pillar-ui-frame">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10.5,
                  color: 'var(--lime)',
                  marginBottom: 14,
                }}
              >
                <span>WAKIL VOICE · ACTIVE THREAD</span>
                <span>TA / EN</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                <div className="voice-wave voice-wave--speaking" style={{ height: 34 }}>
                  <span className="voice-bar" style={{ height: 24 }} />
                  <span className="voice-bar" style={{ height: 24 }} />
                  <span className="voice-bar" style={{ height: 24 }} />
                  <span className="voice-bar" style={{ height: 24 }} />
                  <span className="voice-bar" style={{ height: 24 }} />
                </div>
                <span style={{ fontSize: 13, color: 'var(--ink)' }}>
                  “My Mumbai landlord hasn’t returned my ₹80,000 deposit.”
                </span>
              </div>
              <div
                style={{
                  borderTop: '1px solid var(--line-subtle)',
                  paddingTop: 12,
                  fontSize: 12.5,
                  color: 'var(--muted)',
                  lineHeight: 1.55,
                }}
              >
                Under Maharashtra Rent Control rules, request itemised deductions in writing
                and issue a 15-day formal demand notice before approaching the Rent Authority.
              </div>
            </div>
          </motion.div>

          <motion.div
            className="pillar-panel pillar-panel-umber"
            initial={reduced ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ ...SPRING, delay: 0.08 }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 14 }}>
              <span className="status-badge--live">Live · .txt export</span>
              <h3 className="editorial-h2" style={{ fontSize: 'clamp(28px, 3vw, 36px)' }}>
                Draft Canvas & Briefs
              </h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--muted)', maxWidth: '38ch' }}>
                Generate clean demand notices, HR escalations, or consumer letters, edit them
                side by side, and choose whether to send yourself or share a brief with counsel.
              </p>
              <Link to={askTarget} className="pillar-outline-btn">
                <FileText size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Open Draft Canvas</span>
              </Link>
            </div>

            <div className="pillar-ui-frame">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10.5,
                  color: 'var(--muted-dim)',
                  marginBottom: 12,
                }}
              >
                <span>DEMAND NOTICE DRAFT · CASE BRIEF</span>
                <span style={{ color: 'var(--lime)' }}>EDITABLE</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div
                  style={{
                    border: '1px solid var(--line-subtle)',
                    borderRadius: 10,
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ fontSize: 10.5, color: 'var(--muted-dim)' }}>Statute</div>
                  <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 2 }}>
                    Model Tenancy Act
                  </div>
                </div>
                <div
                  style={{
                    border: '1px solid var(--line-subtle)',
                    borderRadius: 10,
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ fontSize: 10.5, color: 'var(--muted-dim)' }}>Forum</div>
                  <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 2 }}>
                    Rent Authority
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <span>No contact details shared without consent</span>
                <span style={{ color: 'var(--lime)' }}>Export .txt</span>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="capabilities-matrix" role="list" aria-label="Wakil capabilities status">
          {CAPABILITIES_LIST.map((cap) => (
            <div key={cap.id} className="capability-row" role="listitem">
              <div>
                <div style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--ink)', marginBottom: 4 }}>
                  {cap.title}
                </div>
                <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--muted)' }}>
                  {cap.detail}
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                {cap.badges.map((badge) => (
                  <span
                    key={badge.label}
                    className={
                      badge.kind === 'live' ? 'status-badge--live' : 'status-badge--roadmap'
                    }
                  >
                    {badge.label}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
