import { memo } from 'react'
import { motion } from 'framer-motion'
import { AssistantBody } from './AssistantBody'
import type { MessageRowProps } from './types'
import './chat.css'

/**
 * Settled message row. Memoised so the per-token re-render of the streaming
 * row never repaints the conversation history above it.
 */
export const MessageRow = memo(function MessageRow(props: MessageRowProps) {
  const { message, reduced } = props
  const isUser = message.role === 'user'

  return (
    <motion.div
      className={
        isUser
          ? 'chat-msg-row chat-user-bubble'
          : 'chat-msg-row chat-msg-row--assistant'
      }
      layout={reduced ? undefined : 'position'}
      initial={reduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduced
          ? undefined
          : { type: 'spring', stiffness: 100, damping: 20 }
      }
      style={{
        alignSelf: isUser ? 'flex-end' : 'flex-start',
        width: isUser ? undefined : '100%',
      }}
    >
      {isUser ? (
        message.content
      ) : (
        <AssistantBody {...props} streaming={false} />
      )}
    </motion.div>
  )
})
