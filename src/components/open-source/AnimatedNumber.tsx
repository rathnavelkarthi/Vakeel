import NumberFlow, { usePrefersReducedMotion } from '@number-flow/react'

interface AnimatedNumberProps {
  value: number
  suffix?: string
  prefix?: string
  duration?: number
}

/**
 * Powered by NumberFlow (@number-flow/react) per pick-ui-library curation.
 */
export function AnimatedNumber({
  value,
  suffix = '',
  prefix = '',
}: AnimatedNumberProps) {
  const reduced = usePrefersReducedMotion()

  return (
    <span style={{ fontVariantNumeric: 'tabular-nums', display: 'inline-flex', alignItems: 'baseline' }}>
      <NumberFlow
        value={value}
        prefix={prefix || undefined}
        suffix={suffix || undefined}
        respectMotionPreference
        animated={!reduced}
      />
    </span>
  )
}
