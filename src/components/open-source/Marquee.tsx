import React from 'react'
import { useReducedMotion } from 'framer-motion'
import { useVisibilityGate } from '../../features/landing/useVisibilityGate'

interface MarqueeProps {
  children: React.ReactNode
  pauseOnHover?: boolean
  reverse?: boolean
  durationSec?: number
  className?: string
}

/**
 * Adapted from Magic UI Marquee (magicui.design).
 * GPU transform-only continuous strip with smooth edge fade and pause-on-hover.
 * The strip is paused whenever it is off screen, the tab is hidden, or the
 * user prefers reduced motion (the CSS media rule removes the animation).
 */
export function Marquee({
  children,
  pauseOnHover = true,
  reverse = false,
  durationSec = 34,
  className = '',
}: MarqueeProps) {
  const reduced = useReducedMotion()
  const gate = useVisibilityGate<HTMLDivElement>(!reduced)
  const running = gate.active && !reduced

  return (
    <div
      ref={gate.ref}
      className={`vakeel-marquee ${pauseOnHover ? 'vakeel-marquee--pause' : ''} ${className}`}
      style={{ '--marquee-duration': `${durationSec}s` } as React.CSSProperties}
    >
      {/* Play state is left unset while running so pause-on-hover CSS still wins. */}
      <div
        className={`vakeel-marquee-track ${
          reverse ? 'vakeel-marquee-track--reverse' : ''
        }`}
        style={{ animationPlayState: running ? undefined : 'paused' }}
      >
        <div className="vakeel-marquee-group">{children}</div>
        <div className="vakeel-marquee-group" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  )
}
