import { FileText, Lock, Scale, ShieldAlert, ShieldCheck } from 'lucide-react'

const TRUST_CARDS = [
  {
    id: 'info-not-advice',
    icon: Scale,
    title: 'Information, not legal advice',
    body: 'Wakil explains Indian statutes, deadlines, and preparation steps. It is not an advocate, creates no lawyer-client relationship, and cannot represent you in court.',
  },
  {
    id: 'sources',
    icon: FileText,
    title: 'How legal sources work',
    body: 'Wakil highlights relevant Acts and sections in plain language. Always verify the exact statutory text and local state rules before filing or sending a notice.',
  },
  {
    id: 'data-files',
    icon: Lock,
    title: 'How your data & files are handled',
    body: 'In this preview, case threads and settings stay locally in your browser (localStorage). Submitted prompts and plain-text snippets are sent over HTTPS to the AI/voice API; binary PDFs and images are not uploaded for OCR.',
  },
  {
    id: 'consent',
    icon: ShieldCheck,
    title: 'Explicit consent before sharing',
    body: 'Our team may review your case and route a lawyer privately if you apply in chat.',
  },
]

export default function TrustSection() {
  return (
    <section id="trust" className="paper-section">
      <div className="section-inner">
        <div style={{ maxWidth: 640, marginBottom: 44 }}>
          <div className="paper-eyebrow">TRUST & LIMITATIONS</div>
          <h2 className="editorial-h2">
            Legal clarity requires{' '}
            <span className="accent-italic">clear boundaries.</span>
          </h2>
        </div>

        <div className="trust-grid">
          {TRUST_CARDS.map((card) => {
            const Icon = card.icon
            return (
              <div key={card.id} className="trust-card">
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    border: '1px solid var(--paper-line)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 14,
                    color: 'var(--paper-ink)',
                  }}
                >
                  <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3 style={{ margin: '0 0 8px', fontSize: 17.5, fontWeight: 600 }}>
                  {card.title}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: 14,
                    lineHeight: 1.6,
                    color: 'var(--paper-muted)',
                  }}
                >
                  {card.body}
                </p>
              </div>
            )
          })}
        </div>

        <div className="urgent-callout" role="note" aria-label="Urgent legal situations">
          <ShieldAlert
            size={20}
            strokeWidth={1.75}
            style={{ flexShrink: 0, marginTop: 2 }}
            aria-hidden="true"
          />
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 600, marginBottom: 4 }}>
              When to contact an advocate immediately
            </div>
            <div style={{ fontSize: 13.5, lineHeight: 1.55 }}>
              Do not rely on AI legal information alone for arrest or police custody, an FIR
              registered against you, a court summons with an approaching hearing date, or
              expiring statutory limitation deadlines.
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
