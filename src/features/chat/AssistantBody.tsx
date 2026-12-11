import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  Copy,
  CornerDownRight,
  RotateCcw,
  ShieldCheck,
  Square,
  ThumbsDown,
  ThumbsUp,
  Users,
  Volume2,
} from 'lucide-react'
import { AiPulseOrb } from '../../components/AiPulseOrb'
import { MarkdownRenderer } from '../../components/MarkdownRenderer'
import { ActionTooltip } from '../../components/open-source/BaseUiTooltip'
import { getWakilModeLabel } from '../../lib/chatApi'
import type { MessageRowProps } from './types'
import './chat.css'

interface AssistantBodyProps extends MessageRowProps {
  /** When true the row shows the live caret/skeleton and hides the action bar. */
  streaming: boolean
}

/**
 * Shared body for settled and streaming assistant rows. Keeping the DOM shape
 * identical across the streaming boundary means the transition to a finished
 * answer only adds the action bar — it never reflows or drops the message.
 */
export function AssistantBody({
  message,
  languageMode,
  t,
  listening,
  busy,
  reduced,
  copiedMsgId,
  speakingMsgId,
  linkedRequest,
  isLatestStandardAssistant,
  followUpSuggestions,
  callbacks,
  streaming,
}: AssistantBodyProps) {
  if (message.kind === 'lawyer-request') {
    const routed =
      linkedRequest?.status === 'ROUTED' &&
      linkedRequest.assignedAdvocateIds.length > 0

    return (
      <div className="chat-request-card">
        {routed ? (
          <Users size={15} color="var(--lime)" />
        ) : (
          <ShieldCheck size={15} color="var(--lime)" />
        )}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' }}>
            {routed
              ? t.chat.lawyerRequestRoutedTitle
              : t.chat.lawyerRequestReceivedTitle}
          </div>
          <div
            style={{
              fontSize: 12,
              lineHeight: 1.55,
              color: 'var(--muted)',
              marginTop: 3,
            }}
          >
            {routed
              ? `${linkedRequest!.assignedAdvocateIds.length} lawyer${
                  linkedRequest!.assignedAdvocateIds.length > 1 ? 's' : ''
                } from our guidance panel has been assigned. Check your case file for next steps.`
              : message.content}
          </div>
          {linkedRequest && (
            <div
              style={{
                fontSize: 10.5,
                color: 'var(--muted-dim)',
                marginTop: 6,
                letterSpacing: '0.05em',
              }}
            >
              REQUEST {linkedRequest.id.replace('req-', '#')} ·{' '}
              {linkedRequest.status}
            </div>
          )}
        </div>
      </div>
    )
  }

  const modelBadge = getWakilModeLabel(message.modelUsed, languageMode)

  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <AiPulseOrb
        state={streaming ? 'thinking' : listening ? 'listening' : 'idle'}
        size={28}
      />

      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
          }}
        >
          <span style={{ fontWeight: 600, color: 'var(--ink)' }}>
            {modelBadge}
          </span>
          {streaming && (
            <span
              data-testid="streaming-indicator"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11,
                color: 'var(--lime)',
                fontWeight: 500,
              }}
            >
              <span className="streaming-dot" aria-hidden="true" />
              <span>
                {message.content
                  ? t.chat.streamingLabel
                  : t.chat.thinkingLabel}
              </span>
            </span>
          )}
        </div>

        {message.modelUsed === 'offline-fallback' && (
          <div role="status" className="chat-offline-note">
            {languageMode === 'Tamil'
              ? 'நேரடி சேவை எட்டவில்லை; பொது இந்திய சட்ட வழிகாட்டல் காட்டப்படுகிறது.'
              : 'Live AI unreachable; showing general Indian guidance.'}
          </div>
        )}

        {message.content ? (
          <div style={{ fontSize: 14.5, color: 'var(--ink)' }}>
            <MarkdownRenderer
              text={message.content}
              onOpenDraft={callbacks.onOpenDraft}
            />
            {streaming && (
              <span className="streaming-caret" aria-hidden="true" />
            )}
          </div>
        ) : (
          <div
            className="streaming-skeleton"
            aria-label={t.chat.thinkingLabel}
          >
            <div className="streaming-shimmer-line" style={{ width: '92%' }} />
            <div className="streaming-shimmer-line" style={{ width: '78%' }} />
            <div className="streaming-shimmer-line" style={{ width: '54%' }} />
          </div>
        )}

        {message.citations && message.citations.length > 0 && (
          <div className="chat-citations-chips">
            {message.citations.map((cit) => (
              <span key={cit} className="chat-citation-chip">
                {cit}
              </span>
            ))}
          </div>
        )}

        {!streaming && message.content && (
          <div className="msg-action-bar">
            <ActionTooltip
              label={
                copiedMsgId === message.id
                  ? t.chat.actions.copied
                  : t.chat.actions.copy
              }
            >
              <button
                type="button"
                data-testid="msg-copy-btn"
                className={`msg-action-btn pressable ${
                  copiedMsgId === message.id ? 'msg-action-btn--active' : ''
                }`}
                onClick={() => callbacks.onCopy(message)}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {copiedMsgId === message.id ? (
                    <motion.span
                      key="copied"
                      initial={reduced ? false : { opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduced ? undefined : { opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.14 }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Check size={12} color="var(--lime)" />
                      <span>{t.chat.actions.copied}</span>
                    </motion.span>
                  ) : (
                    <motion.span
                      key="copy"
                      initial={reduced ? false : { opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduced ? undefined : { opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.14 }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Copy size={12} />
                      <span>{t.chat.actions.copy}</span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            </ActionTooltip>

            <ActionTooltip
              label={
                speakingMsgId === message.id
                  ? t.chat.actions.stopListen
                  : t.chat.actions.listen
              }
            >
              <button
                type="button"
                data-testid="msg-listen-btn"
                className={`msg-action-btn pressable ${
                  speakingMsgId === message.id ? 'msg-action-btn--active' : ''
                }`}
                onClick={() => callbacks.onListen(message)}
              >
                {speakingMsgId === message.id ? (
                  <>
                    <Square size={11} fill="var(--lime)" />
                    <span>{t.chat.actions.stopListen}</span>
                  </>
                ) : (
                  <>
                    <Volume2 size={12} />
                    <span>{t.chat.actions.listen}</span>
                  </>
                )}
              </button>
            </ActionTooltip>

            {isLatestStandardAssistant && (
              <ActionTooltip label={t.chat.actions.regenerate}>
                <button
                  type="button"
                  data-testid="msg-regen-btn"
                  className="msg-action-btn pressable"
                  disabled={busy}
                  onClick={() => callbacks.onRegenerate()}
                >
                  <RotateCcw size={12} />
                  <span>{t.chat.actions.regenerate}</span>
                </button>
              </ActionTooltip>
            )}

            <ActionTooltip label={t.chat.actions.helpful}>
              <motion.button
                type="button"
                data-testid="msg-thumb-up"
                aria-label={t.chat.actions.helpful}
                aria-pressed={message.reaction === 'up'}
                whileTap={reduced ? undefined : { scale: 0.9 }}
                className={`msg-action-btn msg-action-btn--icon pressable ${
                  message.reaction === 'up' ? 'msg-action-btn--active' : ''
                }`}
                onClick={() =>
                  callbacks.onReaction(message.id, 'up', message.reaction)
                }
              >
                <ThumbsUp size={12} />
              </motion.button>
            </ActionTooltip>

            <ActionTooltip label={t.chat.actions.notHelpful}>
              <motion.button
                type="button"
                data-testid="msg-thumb-down"
                aria-label={t.chat.actions.notHelpful}
                aria-pressed={message.reaction === 'down'}
                whileTap={reduced ? undefined : { scale: 0.9 }}
                className={`msg-action-btn msg-action-btn--icon pressable ${
                  message.reaction === 'down'
                    ? 'msg-action-btn--down-active'
                    : ''
                }`}
                onClick={() =>
                  callbacks.onReaction(message.id, 'down', message.reaction)
                }
              >
                <ThumbsDown size={12} />
              </motion.button>
            </ActionTooltip>
          </div>
        )}

        {isLatestStandardAssistant && !busy && message.content && (
          <div className="chat-followups">
            {followUpSuggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                className="starter-pill pressable"
                style={{ padding: '6px 13px', fontSize: 12 }}
                onClick={() => callbacks.onFollowUp(suggestion)}
              >
                <CornerDownRight size={11} color="var(--muted-dim)" />
                <span>{suggestion}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
