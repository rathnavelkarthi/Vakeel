import { memo, useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

const PROMPT_SAMPLES = [
  'My Mumbai landlord kept my ₹80,000 security deposit…',
  'I got a Bengaluru traffic e-challan for a sold car…',
  'My employer delayed two months full-and-final pay…',
  'I received a Section 138 notice — what should I check?…',
]

/**
 * Isolated perpetual typewriter placeholder cue (memoized so parent never re-renders).
 */
export const LivePromptHint = memo(function LivePromptHint() {
  const reduced = useReducedMotion()
  const [sampleIdx, setSampleIdx] = useState(0)
  const [charCount, setCharCount] = useState(PROMPT_SAMPLES[0].length)

  useEffect(() => {
    if (reduced) return
    let mounted = true
    let charTimer: number | undefined
    let switchTimer: number | undefined

    setCharCount(0)
    const target = PROMPT_SAMPLES[sampleIdx]
    let current = 0

    charTimer = window.setInterval(() => {
      if (!mounted) return
      current += 2
      if (current >= target.length) {
        setCharCount(target.length)
        if (charTimer) window.clearInterval(charTimer)
        switchTimer = window.setTimeout(() => {
          if (mounted) {
            setSampleIdx((i) => (i + 1) % PROMPT_SAMPLES.length)
          }
        }, 2600)
      } else {
        setCharCount(current)
      }
    }, 34)

    return () => {
      mounted = false
      if (charTimer) window.clearInterval(charTimer)
      if (switchTimer) window.clearTimeout(switchTimer)
    }
  }, [sampleIdx, reduced])

  const shown = reduced
    ? PROMPT_SAMPLES[0]
    : PROMPT_SAMPLES[sampleIdx].slice(0, charCount)

  return (
    <span
      style={{
        fontSize: 11.5,
        color: 'var(--muted-dim)',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        pointerEvents: 'none',
      }}
    >
      Try: “{shown}”
    </span>
  )
})

/**
 * Isolated subtle breathing indicator for live workspace readiness.
 */
export const LiveStatusDot = memo(function LiveStatusDot({
  label,
}: {
  label: string
}) {
  const reduced = useReducedMotion()

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        fontFamily: 'var(--font-mono)',
        fontSize: 10.5,
        letterSpacing: '0.09em',
        textTransform: 'uppercase',
        color: 'var(--muted-dim)',
      }}
    >
      <motion.span
        aria-hidden="true"
        animate={
          reduced
            ? undefined
            : { opacity: [0.45, 1, 0.45], scale: [0.92, 1.06, 0.92] }
        }
        transition={
          reduced
            ? undefined
            : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }
        }
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: 'var(--lime)',
          display: 'inline-block',
        }}
      />
      <span>{label}</span>
    </span>
  )
})
