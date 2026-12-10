import { Link } from 'react-router-dom'

export function BrandMark({
  to = '/',
  size = 18,
  showDot = true,
}: {
  to?: string
  size?: number
  showDot?: boolean
}) {
  return (
    <Link
      to={to}
      className="brand-mark"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 7,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: '-0.045em',
        color: 'var(--ink)',
        lineHeight: 1,
      }}
    >
      {showDot && (
        <span
          aria-hidden="true"
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: 'var(--lime)',
            boxShadow: '0 0 10px rgba(215, 243, 106, 0.5)',
            flexShrink: 0,
          }}
        />
      )}
      <span>vakeelapp.</span>
    </Link>
  )
}
