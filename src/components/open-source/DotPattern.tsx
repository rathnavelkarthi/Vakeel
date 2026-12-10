import React, { useId } from 'react'

interface DotPatternProps {
  width?: number
  height?: number
  cr?: number
  color?: string
  className?: string
  style?: React.CSSProperties
}

/**
 * Adapted from Magic UI DotPattern (magicui.design).
 * Crisp SVG dot grid with radial fade mask.
 */
export function DotPattern({
  width = 20,
  height = 20,
  cr = 1.1,
  color = 'rgba(17, 17, 14, 0.14)',
  className,
  style,
}: DotPatternProps) {
  const patternId = useId()

  return (
    <svg
      aria-hidden="true"
      className={className}
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        WebkitMaskImage:
          'radial-gradient(62% 58% at 50% 42%, black 20%, transparent 100%)',
        maskImage:
          'radial-gradient(62% 58% at 50% 42%, black 20%, transparent 100%)',
        ...style,
      }}
    >
      <defs>
        <pattern
          id={patternId}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
        >
          <circle cx={cr * 1.5} cy={cr * 1.5} r={cr} fill={color} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  )
}
