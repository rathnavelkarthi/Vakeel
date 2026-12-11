import type { ChatMessage, LawyerRequest } from '../../data/mockData'
import type { AppTranslations, LanguageMode } from '../../lib/i18n'

/** Stable translation object returned by getTranslations(). */
export type ChatTranslations = AppTranslations

/**
 * Callbacks handed to message rows. The object is memoised in ChatPage so a
 * keystroke in the composer never re-renders the (memoised) settled rows.
 */
export interface MessageCallbacks {
  onCopy: (message: ChatMessage) => void
  onListen: (message: ChatMessage) => void
  onRegenerate: () => void
  onReaction: (messageId: string, reaction: 'up' | 'down', current?: 'up' | 'down') => void
  onOpenDraft: (title: string, content: string) => void
  onFollowUp: (text: string) => void
}

export interface MessageRowProps {
  message: ChatMessage
  languageMode: LanguageMode
  t: ChatTranslations
  listening: boolean
  /** Mirrors the page-level `loading` so regen/follow-ups keep their old gating. */
  busy: boolean
  /** useReducedMotion() is boolean | null until the media query resolves. */
  reduced: boolean | null
  copiedMsgId: string | null
  speakingMsgId: string | null
  linkedRequest?: LawyerRequest
  isLatestStandardAssistant: boolean
  followUpSuggestions: readonly string[]
  callbacks: MessageCallbacks
}
