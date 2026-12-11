import { memo, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

const PROMPT_SAMPLES = [
  'My Mumbai landlord kept my ₹80,000 security deposit…',
  'I got a Bengaluru traffic e-challan for a sold car…',
  'My employer delayed two months full-and-final pay…',
  'I received a Section 138 notice — what should I check?…',
]

const CHARS_PER_TICK = 2
const TICK_MS = 34
const HOLD_MS = 2600

/**
 * Isolated perpetual typewriter placeholder cue (memoized so parent never re-renders).
 * The reveal is driven by a single requestAnimationFrame loop writing straight
 * into a DOM node — no React state, so no re-render per character.
 */
export const LivePromptHint = memo(function LivePromptHint() {
  const reduced = useReducedMotion()
  const textRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (reduced) return
    const el = textRef.current
    if (!el) return

    let frame = 0
    let sampleIdx = 0
    let shown = 0
    let typing = true
    let lastStep = 0
    let holdUntil = 0

    const write = (value: string) => {
      if (el.textContent !== value) el.textContent = value
    }

    const tick = (now: number) => {
      frame = window.requestAnimationFrame(tick)
      if (document.hidden) return

      const target = PROMPT_SAMPLES[sampleIdx]

      if (typing) {
        if (now - lastStep < TICK_MS) return
        lastStep = now
        shown = Math.min(shown + CHARS_PER_TICK, target.length)
        write(target.slice(0, shown))
        if (shown >= target.length) {
          typing = false
          holdUntil = now + HOLD_MS
        }
        return
      }

      if (now < holdUntil) return
      sampleIdx = (sampleIdx + 1) % PROMPT_SAMPLES.length
      shown = 0
      typing = true
      lastStep = now
      write('')
    }

    write('')
    lastStep = window.performance.now()
    frame = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(frame)
    }
  }, [reduced])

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
      Try: “<span ref={textRef}>{PROMPT_SAMPLES[0]}</span>”
    </span>
  )
})

/**
 * Isolated subtle breathing indicator for live workspace readiness.
 * The breathing only runs while the dot is on screen and the tab is visible.
 */
export const LiveStatusDot = memo(function LiveStatusDot({
  label,
}: {
  label: string
}) {
  const reduced = useReducedMotion()
  const dotRef = useRef<HTMLSpanElement>(null)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (reduced) return
    const el = dotRef.current
    if (!el) return

    let inView = false
    let tabVisible = !document.hidden
    const sync = () => setRunning(inView && tabVisible)

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) inView = entry.isIntersecting
        sync()
      },
      { threshold: 0 }
    )
    observer.observe(el)

    const onVisibility = () => {
      tabVisible = !document.hidden
      sync()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [reduced])

  const active = !reduced && running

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
        ref={dotRef}
        aria-hidden="true"
        animate={
          active
            ? { opacity: [0.45, 1, 0.45], scale: [0.92, 1.06, 0.92] }
            : undefined
        }
        transition={
          active
            ? { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }
            : undefined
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
