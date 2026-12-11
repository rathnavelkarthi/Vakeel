import { useState } from 'react'
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Magnetic } from '../../components/open-source/Magnetic'
import { LANDING_FAQS } from '../../data/mockData'

export default function FaqCtaSection() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const askTarget = '/app'

  return (
    <section id="faqs" className="chambers-section">
      <div className="section-inner">
        <div className="split-2">
          <div>
            <div className="chambers-eyebrow">QUESTIONS</div>
            <h2 className="editorial-h2">A few things worth knowing.</h2>
            <p
              style={{
                marginTop: 14,
                fontSize: 14,
                lineHeight: 1.6,
                color: 'var(--muted-dim)',
                maxWidth: '34ch',
              }}
            >
              Plain answers about guest access, statutory sources, document limits, and sample
              advocate profiles.
            </p>
            <div style={{ marginTop: 20 }}>
              <Link to={askTarget} className="editorial-text-cta">
                <span>Ask Wakil directly</span>
                <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div>
            {LANDING_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx
              const panelId = `faq-panel-${idx}`
              return (
                <div key={item.q} className="faq-item">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="faq-trigger"
                  >
                    <span>{item.q}</span>
                    <span
                      className="faq-chevron"
                      aria-hidden="true"
                      style={{
                        transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                        color: isOpen ? 'var(--lime)' : 'var(--muted)',
                      }}
                    >
                      <Plus size={18} strokeWidth={1.75} />
                    </span>
                  </button>
                  <div
                    id={panelId}
                    className={`faq-panel ${isOpen ? 'open' : ''}`}
                    hidden={!isOpen}
                  >
                    <div className="faq-panel-inner">
                      <div
                        style={{
                          padding: '0 4px 20px',
                          fontSize: 14,
                          lineHeight: 1.62,
                          color: 'var(--muted)',
                        }}
                      >
                        {item.a}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div id="get-started" className="cta-panel" style={{ marginTop: 88 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 className="editorial-h2">
              Start with your question.{' '}
              <span className="accent-italic" style={{ color: 'var(--lime)' }}>
                Understand your next step.
              </span>
            </h2>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
              Ask in English or Tamil (தமிழ்)—no signup required to start.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <Magnetic intensity={0.22}>
              <Link to={askTarget} className="btn-island">
                <span>Ask Vakeel AI</span>
                <span className="btn-island-circle" aria-hidden="true">
                  <ArrowUpRight size={15} strokeWidth={1.75} />
                </span>
              </Link>
            </Magnetic>
            <Link to="/app/advocates" className="btn-ghost pressable">
              <span>Browse sample advocates</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
