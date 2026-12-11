import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { LANDING_SCENARIOS } from '../../data/mockData'
import { useAuth } from '../../lib/auth'
import { SPRING } from './landingMotion'

export default function ScenariosSection() {
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  const { createCaseFromPrompt, sendUserMessage } = useAuth()
  const [activeEverydayId, setActiveEverydayId] = useState<string>(LANDING_SCENARIOS[0].id)

  const activeEveryday =
    LANDING_SCENARIOS.find((s) => s.id === activeEverydayId) || LANDING_SCENARIOS[0]

  function launchPrompt(text: string) {
    const trimmed = text.trim()
    if (!trimmed) {
      navigate('/app')
      return
    }
    const created = createCaseFromPrompt(trimmed)
    navigate(`/app/chat/${created.id}`)
    void sendUserMessage(created.id, trimmed)
  }

  return (
    <section id="everyday" className="stone-section">
      <div className="section-inner">
        <motion.p
          className="statement-lead"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={SPRING}
        >
          Vakeelapp turns everyday legal confusion into structured Indian statutory facts.{' '}
          <span className="statement-lead-muted">
            Start with a question in plain language, inspect what records matter, and decide
            whether you want a draft notice or an advocate consultation.
          </span>
        </motion.p>

        <div style={{ marginTop: 64, marginBottom: 32 }}>
          <div className="paper-eyebrow">EVERYDAY INDIAN LAW</div>
          <h2 className="editorial-h2">
            Pick a scenario to inspect{' '}
            <br />
            <span className="accent-italic">or start in Wakil.</span>
          </h2>
        </div>

        <div className="scenario-split">
          <div className="scenario-list" role="tablist" aria-label="Indian legal scenarios">
            {LANDING_SCENARIOS.map((sc) => {
              const selected = sc.id === activeEveryday.id
              return (
                <button
                  key={sc.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`paper-row ${selected ? 'active' : ''}`}
                  onClick={() => setActiveEverydayId(sc.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                        color: selected ? 'var(--paper-ink)' : 'var(--paper-muted)',
                        fontWeight: selected ? 700 : 400,
                      }}
                    >
                      {sc.num}
                    </span>
                    <div>
                      <div style={{ fontSize: 16.5, fontWeight: 600, marginBottom: 4 }}>
                        {sc.title}
                      </div>
                      <div style={{ fontSize: 13.5, lineHeight: 1.5, color: 'var(--paper-muted)' }}>
                        {sc.shortDesc}
                      </div>
                    </div>
                  </div>
                  <ArrowRight
                    size={16}
                    strokeWidth={1.75}
                    color="var(--paper-muted)"
                    className="arrow-icon"
                    style={{ flexShrink: 0 }}
                    aria-hidden="true"
                  />
                </button>
              )
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeEveryday.id}
              role="tabpanel"
              className="scenario-detail-panel"
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    letterSpacing: '0.08em',
                    color: 'var(--lime)',
                  }}
                >
                  {activeEveryday.num} · {activeEveryday.practiceArea.toUpperCase()}
                </span>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    color: 'var(--muted-dim)',
                  }}
                >
                  {activeEveryday.typicalForum}
                </span>
              </div>

              <h3 style={{ margin: 0, fontSize: 22, fontWeight: 600, color: 'var(--ink)' }}>
                {activeEveryday.title}
              </h3>

              <div
                style={{
                  background: 'var(--surface-hover)',
                  border: '1px solid var(--line)',
                  borderRadius: 12,
                  padding: '12px 14px',
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: 'var(--ink)',
                }}
              >
                “{activeEveryday.prompt}”
              </div>

              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10.5,
                    letterSpacing: '0.08em',
                    color: 'var(--muted-dim)',
                    marginBottom: 8,
                  }}
                >
                  RELEVANT INDIAN LAWS (VERIFY TEXT)
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {activeEveryday.statutes.map((st) => (
                    <span
                      key={st}
                      style={{
                        border: '1px solid var(--line)',
                        background: 'var(--surface-chip)',
                        borderRadius: 999,
                        padding: '5px 11px',
                        fontSize: 12,
                        color: 'var(--ink)',
                      }}
                    >
                      {st}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10.5,
                    letterSpacing: '0.08em',
                    color: 'var(--muted-dim)',
                    marginBottom: 8,
                  }}
                >
                  RECORDS TO GATHER
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {activeEveryday.evidenceChecklist.map((item) => (
                    <div
                      key={item}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 8,
                        fontSize: 13,
                        color: 'var(--muted)',
                        lineHeight: 1.5,
                      }}
                    >
                      <Check
                        size={14}
                        strokeWidth={2}
                        color="var(--lime)"
                        style={{ flexShrink: 0, marginTop: 3 }}
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ fontSize: 12.5, color: 'var(--muted-dim)', lineHeight: 1.5 }}>
                {activeEveryday.limitationNote}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  flexWrap: 'wrap',
                  paddingTop: 8,
                }}
              >
                <button
                  type="button"
                  onClick={() => launchPrompt(activeEveryday.prompt)}
                  className="btn-island"
                >
                  <span>Ask Wakil about this</span>
                  <span className="btn-island-circle" aria-hidden="true">
                    <ArrowUpRight size={14} strokeWidth={1.75} />
                  </span>
                </button>
                <Link
                  to="/app/advocates"
                  className="arrow-link scenario-advocates-link"
                  style={{
                    fontSize: 13,
                    color: 'var(--muted)',
                    fontWeight: 500,
                    minHeight: 44,
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  Browse sample advocates →
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
