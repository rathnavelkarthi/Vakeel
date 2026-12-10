import { Fragment } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

interface SplitTextRevealProps {
  text: string
  delay?: number
  className?: string
}

/**
 * Adapted from React Bits SplitText / Motion Primitives TextEffect.
 * Animates words strictly via transform + opacity (zero blur filters).
 */
export function SplitTextReveal({
  text,
  delay = 0,
  className,
}: SplitTextRevealProps) {
  const reduced = useReducedMotion()
  const words = text.split(' ')

  if (reduced) {
    return <span className={className}>{text}</span>
  }

  return (
    <span className={className} style={{ display: 'inline-block' }}>
      {words.map((word, idx) => (
        <Fragment key={`${word}-${idx}`}>
          <span
            style={{ display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom' }}
          >
            <motion.span
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                type: 'spring',
                stiffness: 110,
                damping: 20,
                delay: delay + idx * 0.055,
              }}
              style={{ display: 'inline-block' }}
            >
              {word}
            </motion.span>
          </span>
          {idx < words.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </span>
  )
}
