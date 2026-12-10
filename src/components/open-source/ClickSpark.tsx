import React, { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'

interface ClickSparkProps {
  children: React.ReactNode
  sparkColor?: string
  sparkCount?: number
  style?: React.CSSProperties
}

/**
 * Adapted from React Bits ClickSpark (reactbits.dev).
 * Lightweight canvas radial spark micro-feedback on click.
 */
export function ClickSpark({
  children,
  sparkColor = '#D7F36A',
  sparkCount = 8,
  style,
}: ClickSparkProps) {
  const reduced = useReducedMotion()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
      }
    }
  }, [])

  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    if (reduced) return
    const canvas = canvasRef.current
    const wrap = containerRef.current
    if (!canvas || !wrap) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = wrap.getBoundingClientRect()
    canvas.width = rect.width
    canvas.height = rect.height
    const originX = e.clientX - rect.left
    const originY = e.clientY - rect.top

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
    }

    const start = performance.now()
    const duration = 380

    const draw = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.strokeStyle = sparkColor
      ctx.lineWidth = 1.6
      ctx.globalAlpha = 1 - progress

      for (let i = 0; i < sparkCount; i++) {
        const angle = (i * Math.PI * 2) / sparkCount
        const innerR = 4 + eased * 18
        const outerR = innerR + 7 * (1 - progress * 0.6)
        ctx.beginPath()
        ctx.moveTo(
          originX + Math.cos(angle) * innerR,
          originY + Math.sin(angle) * innerR
        )
        ctx.lineTo(
          originX + Math.cos(angle) * outerR,
          originY + Math.sin(angle) * outerR
        )
        ctx.stroke()
      }

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(draw)
      } else {
        rafRef.current = null
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      }
    }

    rafRef.current = requestAnimationFrame(draw)
  }

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      style={{ position: 'relative', ...style }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          pointerEvents: 'none',
          position: 'absolute',
          inset: 0,
          zIndex: 5,
        }}
      />
      {children}
    </div>
  )
}
