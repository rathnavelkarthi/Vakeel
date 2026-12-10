import React from 'react'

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
 */
export function Marquee({
  children,
  pauseOnHover = true,
  reverse = false,
  durationSec = 34,
  className = '',
}: MarqueeProps) {
  return (
    <div
      className={`vakeel-marquee ${pauseOnHover ? 'vakeel-marquee--pause' : ''} ${className}`}
      style={{ '--marquee-duration': `${durationSec}s` } as React.CSSProperties}
    >
      <div
        className={`vakeel-marquee-track ${
          reverse ? 'vakeel-marquee-track--reverse' : ''
        }`}
      >
        <div className="vakeel-marquee-group">{children}</div>
        <div className="vakeel-marquee-group" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  )
}
