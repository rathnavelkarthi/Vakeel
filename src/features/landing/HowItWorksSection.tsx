import { motion, useReducedMotion } from 'framer-motion'
import { SPRING } from './landingMotion'

const HOW_STEPS = [
  {
    num: '01 · Ask',
    title: 'Explain in your own words',
    detail:
      'Type or speak in English or Tamil (தமிழ்). No account or legal jargon required to start.',
  },
  {
    num: '02 · Understand',
    title: 'See which Indian laws apply',
    detail:
      'Read plain-language statutory context, relevant forums, and common limitation deadlines.',
  },
  {
    num: '03 · Organise',
    title: 'Check records & draft a notice',
    detail:
      'Track missing facts, paste key clauses, and edit a demand notice or reply inside Draft Canvas.',
  },
  {
    num: '04 · Take action',
    title: 'Decide your next step',
    detail:
      'Export your .txt draft to send yourself, or review sample advocate profiles with fixed fees upfront.',
  },
]

export default function HowItWorksSection() {
  const reduced = useReducedMotion()

  return (
    <section id="how-it-works" className="chambers-alt">
      <div className="section-inner">
        <div style={{ maxWidth: 640, marginBottom: 44 }}>
          <div className="chambers-eyebrow">HOW IT WORKS</div>
          <h2 className="editorial-h2">
            From confusion to{' '}
            <span className="accent-italic" style={{ color: 'var(--lime)' }}>
              a clear next step.
            </span>
          </h2>
        </div>

        <div className="how-grid">
          {HOW_STEPS.map((step, idx) => (
            <motion.div
              key={step.num}
              className="how-step-card"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ ...SPRING, delay: idx * 0.05 }}
            >
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  letterSpacing: '0.08em',
                  color: 'var(--lime)',
                  marginBottom: 12,
                }}
              >
                {step.num}
              </div>
              <h3 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 600, color: 'var(--ink)' }}>
                {step.title}
              </h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--muted)' }}>
                {step.detail}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
