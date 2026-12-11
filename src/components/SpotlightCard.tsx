import React, { useEffect, useRef } from 'react'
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

/**
 * Cursor-tracking sheen with zero React re-renders.
 * The bounding rect is measured once, kept in a ref, and re-measured only
 * from ResizeObserver / scroll / resize / settle callbacks — never from a
 * pointer handler. The pointer position is committed to the motion values at
 * most once per animation frame.
 */
export function SpotlightCard({
  children,
  className = 'surface-card',
  style,
  interactive = false,
  onClick,
  delay = 0,
}: SpotlightCardProps) {
  const reduced = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const mouseX = useMotionValue(-999)
  const mouseY = useMotionValue(-999)

  const rectRef = useRef<{ left: number; top: number } | null>(null)
  const pendingRef = useRef<{ x: number; y: number } | null>(null)
  const frameRef = useRef<number | null>(null)
  const measureFrameRef = useRef<number | null>(null)
  const invalidateRef = useRef<() => void>(() => {})

  const spotlightBg = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, rgba(215, 243, 106, 0.085), transparent 72%)`

  useEffect(() => {
    if (reduced) return
    const el = ref.current
    if (!el) return

    const measure = () => {
      measureFrameRef.current = null
      const box = el.getBoundingClientRect()
      rectRef.current = { left: box.left, top: box.top }
    }

    const invalidate = () => {
      rectRef.current = null
      if (measureFrameRef.current === null) {
        measureFrameRef.current = window.requestAnimationFrame(measure)
      }
    }
    invalidateRef.current = invalidate

    const isFixed = () => getComputedStyle(el).position === 'fixed'
    let fixed = isFixed()

    const observer = new ResizeObserver(invalidate)
    observer.observe(el)

    const onScroll = () => {
      if (!fixed) invalidate()
    }
    const onResize = () => {
      fixed = isFixed()
      invalidate()
    }

    window.addEventListener('scroll', onScroll, { passive: true, capture: true })
    window.addEventListener('resize', onResize)

    measure()

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', onResize)
      invalidateRef.current = () => {}
      rectRef.current = null
      pendingRef.current = null
      if (measureFrameRef.current !== null) {
        window.cancelAnimationFrame(measureFrameRef.current)
        measureFrameRef.current = null
      }
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current)
        frameRef.current = null
      }
    }
  }, [reduced])

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduced) return
    const rect = rectRef.current
    if (!rect) return

    pendingRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }

    if (frameRef.current === null) {
      frameRef.current = window.requestAnimationFrame(() => {
        frameRef.current = null
        const next = pendingRef.current
        if (!next) return
        pendingRef.current = null
        mouseX.set(next.x)
        mouseY.set(next.y)
      })
    }
  }

  function handleMouseLeave() {
    pendingRef.current = null
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }
    mouseX.set(-999)
    mouseY.set(-999)
  }

  return (
    <motion.div
      ref={ref}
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
      onAnimationComplete={() => invalidateRef.current()}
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
