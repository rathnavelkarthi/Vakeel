import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Search } from 'lucide-react'
import { BrandMark } from '../components/BrandMark'
import { openCommandPalette } from '../components/CommandPalette'
import { ClickSpark } from '../components/open-source/ClickSpark'
import { Magnetic } from '../components/open-source/Magnetic'
import { ScrollProgressLine } from '../components/open-source/ScrollProgressLine'
import { SplitTextReveal } from '../components/open-source/SplitTextReveal'
import { SPRING } from '../features/landing/landingMotion'
import { LandingSectionSkeleton } from '../features/landing/LandingSectionSkeleton'
import { useDeviceTier } from '../features/landing/useDeviceTier'
import { LANDING_TOPICS } from '../data/mockData'
import { useAuth } from '../lib/auth'
import { getTranslations } from '../lib/i18n'
import '../styles/landing.css'

// Lazy so `three` never reaches the entry chunk. The component itself returns
// null unless the `threeHero` flag is on, so the flag-off DOM is unchanged.
const HeroField = React.lazy(() => import('../components/three/HeroField'))

// Below-the-fold sections are code-split. The hero and the floating nav stay
// eager; each Suspense boundary keeps the section order and shows the same
// shared skeleton until its chunk resolves.
const DemoSection = React.lazy(() => import('../features/landing/DemoSection'))
const HowItWorksSection = React.lazy(() => import('../features/landing/HowItWorksSection'))
const ScenariosSection = React.lazy(() => import('../features/landing/ScenariosSection'))
const CapabilitiesSection = React.lazy(() => import('../features/landing/CapabilitiesSection'))
const AdvocatesSection = React.lazy(() => import('../features/landing/AdvocatesSection'))
const TrustSection = React.lazy(() => import('../features/landing/TrustSection'))
const FaqCtaSection = React.lazy(() => import('../features/landing/FaqCtaSection'))
const FooterSection = React.lazy(() => import('../features/landing/FooterSection'))

export function LandingPage() {
  const reduced = useReducedMotion()
  const tier = useDeviceTier()
  const { user, languageMode } = useAuth()

  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const mobileToggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!mobileNavOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileNavOpen(false)
        mobileToggleRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileNavOpen])

  const t = getTranslations(languageMode).landing

  // Guest-first workspace destination (no forced login gate)
  const askTarget = '/app'

  return (
    <div id="top" className="landing-page" data-tier={tier}>
      <ScrollProgressLine />

      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {/* Sticky Floating Pill Navigation */}
      <div className="floating-nav-wrap">
        <nav className="floating-nav" aria-label="Main navigation">
          <BrandMark to="/" />

          <div className="floating-nav-links">
            <a href="#demo">Demo</a>
            <a href="#how-it-works">How it works</a>
            <a href="#everyday">Scenarios</a>
            <a href="#find-a-lawyer">Advocates</a>
            <Link to="/advocates/join">For lawyers</Link>
            <a href="#trust">Trust</a>
            <a href="#faqs">FAQs</a>
          </div>

          <div className="floating-nav-actions">
            <button
              type="button"
              onClick={openCommandPalette}
              className="nav-login-link nav-cmd-btn"
              title="Open command search (Ctrl/Cmd + K)"
              aria-label="Search commands and cases"
              style={{
                border: '1px solid rgba(244,241,232,0.12)',
                background: 'rgba(244,241,232,0.03)',
                cursor: 'pointer',
                alignItems: 'center',
                gap: 6,
                padding: '6px 10px',
              }}
            >
              <Search size={13} strokeWidth={1.75} aria-hidden="true" />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5 }}>⌘K</span>
            </button>

            <Link to={user ? '/app' : '/login'} className="nav-login-link">
              {user ? user.name : 'Log in'}
            </Link>

            <Magnetic intensity={0.2}>
              <Link to={askTarget} className="btn-island btn-island-sm">
                <span>Ask Vakeel AI</span>
                <span className="btn-island-circle" aria-hidden="true">
                  <ArrowUpRight size={13} strokeWidth={1.75} />
                </span>
              </Link>
            </Magnetic>

            <button
              ref={mobileToggleRef}
              type="button"
              className="nav-mobile-toggle"
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
              aria-controls="landing-mobile-drawer"
              onClick={() => setMobileNavOpen((o) => !o)}
            >
              <span
                className="ham-line"
                style={{
                  transform: mobileNavOpen
                    ? 'translateY(0) rotate(45deg)'
                    : 'translateY(-3.5px)',
                }}
              />
              <span
                className="ham-line"
                style={{
                  transform: mobileNavOpen
                    ? 'translateY(0) rotate(-45deg)'
                    : 'translateY(3.5px)',
                }}
              />
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              id="landing-mobile-drawer"
              initial={reduced ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -8 }}
              transition={SPRING}
              style={{
                pointerEvents: 'auto',
                maxWidth: 860,
                margin: '10px auto 0',
                borderRadius: 20,
                background: 'rgba(14, 14, 12, 0.96)',
                backdropFilter: 'blur(20px)',
                border: '1px solid var(--line-strong)',
                padding: '16px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              {[
                { label: 'Demo', href: '#demo' },
                { label: 'How it works', href: '#how-it-works' },
                { label: 'Scenarios', href: '#everyday' },
                { label: 'Advocates', href: '#find-a-lawyer' },
                { label: 'Trust', href: '#trust' },
                { label: 'FAQs', href: '#faqs' },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  style={{
                    fontSize: 15,
                    color: 'var(--ink)',
                    fontWeight: 500,
                    minHeight: 44,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {item.label}
                </a>
              ))}
              <Link
                to="/advocates/join"
                onClick={() => setMobileNavOpen(false)}
                style={{
                  fontSize: 15,
                  color: 'var(--ink)',
                  fontWeight: 500,
                  minHeight: 44,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                For lawyers
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false)
                  openCommandPalette()
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  minHeight: 44,
                  textAlign: 'left',
                  fontSize: 14,
                  color: 'var(--muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                Quick search & commands (⌘K)
              </button>
              <Link
                to={user ? '/app' : '/login'}
                onClick={() => setMobileNavOpen(false)}
                style={{
                  fontSize: 14,
                  color: 'var(--lime)',
                  paddingTop: 10,
                  minHeight: 44,
                  display: 'flex',
                  alignItems: 'center',
                  borderTop: '1px solid var(--line-subtle)',
                }}
              >
                {user ? `Open workspace (${user.name})` : 'Log in / Demo account'}
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <main id="main-content">
        {/* 01. Hero — eager */}
        <section className="chambers-hero">
          <div
            className="chambers-hero-media"
            style={{ backgroundImage: "url('/images/hero-chambers.jpg')" }}
            aria-hidden="true"
          />
          <div className="chambers-hero-scrim" aria-hidden="true" />

          <React.Suspense fallback={null}>
            <HeroField />
          </React.Suspense>

          <div className="chambers-hero-inner">
            <motion.div
              className="chambers-hero-copy"
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING}
            >
              <div className="chambers-eyebrow" style={{ marginBottom: 0 }}>
                {t.eyebrow}
              </div>

              <h1 className="hero-display">
                <SplitTextReveal key={`${languageMode}-top`} text={t.heroTop} />
                <span className="hero-display-italic">
                  <SplitTextReveal key={`${languageMode}-italic`} text={t.heroItalic} delay={0.18} />
                </span>
              </h1>

              <p className="hero-lead">
                {t.heroLead}
              </p>

              <ClickSpark sparkColor="#D7F36A">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 24,
                    flexWrap: 'wrap',
                    marginTop: 6,
                  }}
                >
                  <Magnetic intensity={0.25}>
                    <Link to={askTarget} className="btn-island">
                      <span>{t.askBtn}</span>
                      <span className="btn-island-circle" aria-hidden="true">
                        <ArrowUpRight size={15} strokeWidth={1.75} />
                      </span>
                    </Link>
                  </Magnetic>

                  <a href="#demo" className="editorial-text-cta">
                    <span>{t.seeHowBtn}</span>
                    <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
                  </a>
                </div>
              </ClickSpark>
            </motion.div>
          </div>

          <div className="hero-bottom-strip">
            <div className="hero-bottom-inner">
              {LANDING_TOPICS.slice(0, 4).map((topic) => (
                <span key={topic} className="hero-statute-item">
                  {topic}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 02. Interactive Product Demo */}
        <React.Suspense
          fallback={<LandingSectionSkeleton label="Loading interactive demo" minHeight={520} />}
        >
          <DemoSection />
        </React.Suspense>

        {/* 03. How Vakeelapp Works */}
        <React.Suspense
          fallback={<LandingSectionSkeleton label="Loading how it works" minHeight={320} />}
        >
          <HowItWorksSection />
        </React.Suspense>

        {/* 04. Explore Legal Scenarios */}
        <React.Suspense
          fallback={<LandingSectionSkeleton label="Loading legal scenarios" minHeight={420} />}
        >
          <ScenariosSection />
        </React.Suspense>

        {/* 05. Wakil Capabilities */}
        <React.Suspense
          fallback={<LandingSectionSkeleton label="Loading capabilities" minHeight={520} />}
        >
          <CapabilitiesSection />
        </React.Suspense>

        {/* 06. Advocate Discovery (Preview) */}
        <React.Suspense
          fallback={<LandingSectionSkeleton label="Loading advocates" minHeight={420} />}
        >
          <AdvocatesSection />
        </React.Suspense>

        {/* 07. Trust & Privacy */}
        <React.Suspense
          fallback={<LandingSectionSkeleton label="Loading trust information" minHeight={340} />}
        >
          <TrustSection />
        </React.Suspense>

        {/* 08. FAQs & 09. Final CTA */}
        <React.Suspense
          fallback={<LandingSectionSkeleton label="Loading questions" minHeight={420} />}
        >
          <FaqCtaSection />
        </React.Suspense>
      </main>

      {/* 10. Footer */}
      <React.Suspense
        fallback={<LandingSectionSkeleton label="Loading footer" minHeight={220} />}
      >
        <FooterSection />
      </React.Suspense>
    </div>
  )
}
