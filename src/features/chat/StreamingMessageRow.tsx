import { motion } from 'framer-motion'
import { AssistantBody } from './AssistantBody'
import type { MessageRowProps } from './types'

/**
 * Live row. Deliberately NOT memoised and deliberately without `layout` or
 * content-visibility: it is the only row that changes while tokens arrive, and
 * its indicator/caret must stay in the live render tree every frame.
 */
export function StreamingMessageRow(props: MessageRowProps) {
  const { reduced } = props

  return (
    <motion.div
      style={{ alignSelf: 'flex-start', width: '100%' }}
      initial={reduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduced
          ? undefined
          : { type: 'spring', stiffness: 100, damping: 20 }
      }
    >
      <AssistantBody {...props} streaming />
    </motion.div>
  )
}
