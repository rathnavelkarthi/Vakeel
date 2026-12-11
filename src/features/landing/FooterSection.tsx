import { Link } from 'react-router-dom'
import { BrandMark } from '../../components/BrandMark'
import { openCommandPalette } from '../../components/CommandPalette'
import { useAuth } from '../../lib/auth'
import { getTranslations } from '../../lib/i18n'

export default function FooterSection() {
  const { languageMode } = useAuth()
  const t = getTranslations(languageMode).landing

  return (
    <footer
      style={{
        background: 'var(--bg-elevated)',
        borderTop: '1px solid var(--line-subtle)',
        padding: '56px 24px 32px',
      }}
    >
      <div className="section-inner">
        <div className="footer-grid">
          <div>
            <BrandMark to="/" />
            <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--muted-dim)', maxWidth: '30ch' }}>
              Legal clarity. Before the courtroom.
            </p>
          </div>

          <div className="footer-col">
            <div className="chambers-eyebrow" style={{ marginBottom: 10 }}>
              PRODUCT
            </div>
            <Link to="/app">Ask Vakeel AI</Link>
            <a href="#demo">Interactive Demo</a>
            <a href="#how-it-works">How it works</a>
            <a href="#everyday">Scenarios</a>
          </div>

          <div className="footer-col">
            <div className="chambers-eyebrow" style={{ marginBottom: 10 }}>
              DISCOVERY & ACCOUNT
            </div>
            <Link to="/app/advocates">Sample Advocates</Link>
            <Link to="/advocates/join">Advocate Signup</Link>
            <Link to="/login">Log in / Demo Account</Link>
            <Link to="/onboarding">Onboarding</Link>
            <button
              type="button"
              onClick={openCommandPalette}
              style={{
                background: 'transparent',
                border: 'none',
                padding: 0,
                color: 'inherit',
                font: 'inherit',
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              Command Menu (⌘K)
            </button>
          </div>

          <div className="footer-col">
            <div className="chambers-eyebrow" style={{ marginBottom: 10 }}>
              TRUST & SUPPORT
            </div>
            <a href="#trust">Trust & Privacy</a>
            <a href="#trust">Limitations & Disclaimers</a>
            <a href="#faqs">FAQs</a>
            <a href="#top">Back to top</a>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © 2026 Vakeelapp · {t.disclaimer}
          </span>
        </div>
      </div>
    </footer>
  )
}
