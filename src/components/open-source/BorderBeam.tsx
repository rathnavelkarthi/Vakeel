import { motion, useReducedMotion } from 'framer-motion'
import { useVisibilityGate } from '../../features/landing/useVisibilityGate'

interface BorderBeamProps {
  colorFrom?: string
  colorTo?: string
  duration?: number
  borderRadius?: number
}

/**
 * Adapted from Magic UI BorderBeam (magicui.design).
 * GPU transform-only rotating conic light masked to a 1.5px hairline perimeter.
 * The rotation only runs while the beam is on screen and the tab is visible,
 * and never under reduced motion.
 */
export function BorderBeam({
  colorFrom = 'var(--lime)',
  colorTo = 'rgba(244, 241, 232, 0.25)',
  duration = 9,
  borderRadius = 18,
}: BorderBeamProps) {
  const reduced = useReducedMotion()
  const { ref, active } = useVisibilityGate<HTMLDivElement>(!reduced)

  if (reduced) return null

  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        inset: 0,
        borderRadius,
        padding: 1.5,
        WebkitMask:
          'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMaskComposite: 'xor',
        maskComposite: 'exclude',
        overflow: 'hidden',
        zIndex: 3,
      }}
    >
      <motion.div
        animate={active ? { rotate: 360 } : undefined}
        transition={
          active ? { duration, repeat: Infinity, ease: 'linear' } : undefined
        }
        style={{
          position: 'absolute',
          inset: '-120%',
          background: `conic-gradient(from 0deg, transparent 0deg, transparent 275deg, ${colorTo} 310deg, ${colorFrom} 348deg, transparent 360deg)`,
        }}
      />
    </div>
  )
}
