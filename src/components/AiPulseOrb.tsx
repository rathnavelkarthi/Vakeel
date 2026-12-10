export type OrbState = 'idle' | 'thinking' | 'listening'

interface AiPulseOrbProps {
  state?: OrbState
  size?: number
}

export function AiPulseOrb({ state = 'idle', size = 24 }: AiPulseOrbProps) {
  const isActive = state === 'thinking' || state === 'listening'
  return (
    <span
      className={`vakeel-mark ${isActive ? 'vakeel-mark--active' : ''}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.58),
      }}
      aria-hidden="true"
    >
      v
    </span>
  )
}
