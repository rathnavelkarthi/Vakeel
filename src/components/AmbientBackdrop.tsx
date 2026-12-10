type Variant = 'hero' | 'workspace' | 'auth'

interface AmbientBackdropProps {
  variant?: Variant
  active?: boolean
}

export function AmbientBackdrop({
  variant = 'hero',
  active = false,
}: AmbientBackdropProps) {
  return (
    <div className="ambient-backdrop" aria-hidden="true">
      {variant === 'hero' ? (
        <div className="ambient-wash-hero" />
      ) : variant === 'workspace' ? (
        <div
          className="ambient-wash-workspace"
          data-testid="chat-page-bg"
          data-active={active ? 'true' : 'false'}
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            backgroundImage: [
              'radial-gradient(62% 52% at 78% 8%, rgba(215, 243, 106, 0.065) 0%, transparent 68%)',
              'radial-gradient(54% 48% at 16% 88%, rgba(120, 160, 145, 0.05) 0%, transparent 72%)',
              active
                ? 'radial-gradient(52% 34% at 50% 96%, rgba(215, 243, 106, 0.09) 0%, transparent 70%)'
                : 'radial-gradient(52% 34% at 50% 96%, rgba(244, 241, 232, 0.025) 0%, transparent 70%)',
            ].join(', '),
            transition: 'background-image 280ms ease, opacity 280ms ease',
          }}
        >
          <div
            className="ambient-dot-grid"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage:
                'radial-gradient(rgba(244, 241, 232, 0.05) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
              maskImage:
                'radial-gradient(ellipse 78% 72% at 50% 45%, rgba(0,0,0,0.85) 0%, transparent 100%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 78% 72% at 50% 45%, rgba(0,0,0,0.85) 0%, transparent 100%)',
            }}
          />
        </div>
      ) : (
        <div className="ambient-wash-quiet" />
      )}
    </div>
  )
}
