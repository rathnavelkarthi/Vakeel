import React, { useRef } from 'react'
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion'

interface MagneticProps {
  children: React.ReactNode
  intensity?: number
  className?: string
  style?: React.CSSProperties
}

/**
 * Adapted from Motion Primitives (motion-primitives.com)
 * Smooth cursor-tracking spring physics with zero React re-renders.
 */
export function Magnetic({
  children,
  intensity = 0.24,
  className,
  style,
}: MagneticProps) {
  const reduced = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, { stiffness: 220, damping: 18, mass: 0.2 })
  const y = useSpring(rawY, { stiffness: 220, damping: 18, mass: 0.2 })

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduced || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const offsetX = e.clientX - (rect.left + rect.width / 2)
    const offsetY = e.clientY - (rect.top + rect.height / 2)
    rawX.set(offsetX * intensity)
    rawY.set(offsetY * intensity)
  }

  function handleLeave() {
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ display: 'inline-flex', x, y, ...style }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      {children}
    </motion.div>
  )
}
