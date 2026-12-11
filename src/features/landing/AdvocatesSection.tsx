import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SpotlightCard } from '../../components/SpotlightCard'
import { ADVOCATES_LIST } from '../../data/mockData'

export default function AdvocatesSection() {
  return (
    <section id="find-a-lawyer" className="chambers-alt">
      <div className="section-inner">
        <div className="paper-header-split" style={{ marginBottom: 40 }}>
          <div>
            <div className="chambers-eyebrow">ADVOCATE DISCOVERY (PREVIEW)</div>
            <h2 className="editorial-h2">
              The right expertise.{' '}
              <br />
              <span className="accent-italic" style={{ color: 'var(--lime)' }}>
                Transparent fees upfront.
              </span>
            </h2>
          </div>

          <p
            style={{
              margin: 0,
              fontSize: 14.5,
              lineHeight: 1.6,
              color: 'var(--muted)',
              maxWidth: '44ch',
            }}
          >
            Neutral sample advocate profiles with fixed consultation fees shown upfront —
            no star ratings, promotional tags, or paid rankings.
          </p>
        </div>

        <div className="advocate-bento">
          {ADVOCATES_LIST.slice(0, 3).map((adv, idx) => (
            <SpotlightCard
              key={adv.id}
              className="advocate-card"
              interactive
              delay={idx * 0.05}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10.5,
                    color: 'var(--lime)',
                    letterSpacing: '0.08em',
                  }}
                >
                  PRACTICE FOCUS · {adv.city.toUpperCase()}
                </span>
                <span className="sample-badge">Sample Profile</span>
              </div>

              <div>
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 600, color: 'var(--ink)' }}>
                  {adv.name}
                </h3>
                <div
                  style={{
                    fontSize: 13,
                    color: 'var(--lime)',
                    fontWeight: 500,
                    marginTop: 4,
                  }}
                >
                  {adv.practiceArea}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                  fontSize: 13,
                  color: 'var(--muted)',
                  paddingTop: 12,
                  borderTop: '1px solid var(--line-subtle)',
                }}
              >
                <div>{adv.experienceYears} years at the Bar</div>
                <div>Courts: {adv.courts.join(' · ')}</div>
                <div>Languages: {adv.languages}</div>
                <div>Format: {adv.consultationFormat}</div>
                <div>Next slot: {adv.nextAvailable}</div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                  paddingTop: 12,
                  marginTop: 'auto',
                  borderTop: '1px solid var(--line-subtle)',
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'var(--ink)',
                }}
              >
                <span>{adv.fee}</span>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10.5,
                    fontWeight: 400,
                    color: 'var(--muted-dim)',
                  }}
                >
                  {adv.barCouncilId}
                </span>
              </div>
            </SpotlightCard>
          ))}
        </div>

        <div
          style={{
            marginTop: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <p style={{ margin: 0, fontSize: 12, color: 'var(--muted-dim)', maxWidth: '64ch' }}>
            Sample profiles for directory preview only. Live Bar Council verification and
            explicit consent checks apply before any brief is shared.
          </p>

          <Link to="/app/advocates" className="btn-ghost">
            <span>Browse all sample advocates</span>
            <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
