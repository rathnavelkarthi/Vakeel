import React from 'react'
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from 'framer-motion'

interface SpotlightCardProps {
  children: React.ReactNode
  className?: string
  style?: React.CSSProperties
  featured?: boolean
  interactive?: boolean
  onClick?: () => void
  delay?: number
}

export function SpotlightCard({
  children,
  className = 'surface-card',
  style,
  interactive = false,
  onClick,
  delay = 0,
}: SpotlightCardProps) {
  const reduced = useReducedMotion()
  const mouseX = useMotionValue(-999)
  const mouseY = useMotionValue(-999)

  const spotlightBg = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, rgba(215, 243, 106, 0.085), transparent 72%)`

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduced) return
    const rect = e.currentTarget.getBoundingClientRect()
    mouseX.set(e.clientX - rect.left)
    mouseY.set(e.clientY - rect.top)
  }

  function handleMouseLeave() {
    mouseX.set(-999)
    mouseY.set(-999)
  }

  return (
    <motion.div
      className={`${className} spotlight-card ${
        interactive ? 'spotlight-card-interactive' : ''
      }`}
      style={{ position: 'relative', overflow: 'hidden', ...style }}
      initial={reduced ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        type: 'spring',
        stiffness: 100,
        damping: 20,
        delay,
      }}
      whileHover={
        !reduced && interactive
          ? {
              y: -2,
              transition: { type: 'spring', stiffness: 260, damping: 24 },
            }
          : undefined
      }
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
    >
      {!reduced && (
        <motion.div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: spotlightBg,
            zIndex: 0,
          }}
        />
      )}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 'inherit',
          height: '100%',
          width: '100%',
        }}
      >
        {children}
      </div>
    </motion.div>
  )
}
