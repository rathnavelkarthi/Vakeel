interface LandingSectionSkeletonProps {
  label: string
  minHeight?: number
}

/** Static, token-only placeholder shown while a lazy landing chunk loads. */
export function LandingSectionSkeleton({
  label,
  minHeight = 360,
}: LandingSectionSkeletonProps) {
  return (
    <div
      className="landing-section-skeleton"
      role="status"
      aria-label={label}
      style={{ minHeight }}
    >
      <div className="landing-section-skeleton-inner">
        <span className="landing-section-skeleton-eyebrow" />
        <span className="landing-section-skeleton-title" />
        <span className="landing-section-skeleton-line" />
        <span className="landing-section-skeleton-line landing-section-skeleton-line--short" />
      </div>
    </div>
  )
}
