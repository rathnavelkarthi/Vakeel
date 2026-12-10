import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion'

/**
 * Adapted from Motion Primitives ScrollProgress.
 * Hairline scaleX reading indicator pinned along the top edge.
 */
export function ScrollProgressLine() {
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  })

  if (reduced) return null

  return (
    <motion.div
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 2,
        background: 'var(--lime)',
        transformOrigin: '0% 50%',
        scaleX,
        zIndex: 55,
        pointerEvents: 'none',
      }}
    />
  )
}
