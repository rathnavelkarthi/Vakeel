import { useMemo } from 'react'
import { Command } from 'cmdk'
import { Sparkles } from 'lucide-react'
import { WAKIL_MODES } from '../../lib/chatApi'
import type { LanguageMode } from '../../lib/i18n'
import './chat.css'

interface ComposerSuggestionsProps {
  languageMode: LanguageMode
  extraPrompts: readonly string[]
  /** Inserts text into the composer — never submits the form. */
  onPick: (text: string) => void
}

interface Suggestion {
  id: string
  label: string
  hint: string
  insert: string
}

/** cmdk-backed chips computed from the Wakil tiers plus the follow-up prompts. */
export function ComposerSuggestions({
  languageMode,
  extraPrompts,
  onPick,
}: ComposerSuggestionsProps) {
  const suggestions = useMemo<Suggestion[]>(() => {
    const modes: Suggestion[] = WAKIL_MODES.map((mode) => ({
      id: `mode:${mode.id}`,
      label:
        languageMode === 'Tamil'
          ? `வக்கீல் ${mode.badge}`
          : mode.label,
      hint: mode.description,
      insert: mode.label,
    }))
    const prompts: Suggestion[] = extraPrompts.map((prompt, index) => ({
      id: `prompt:${index}`,
      label: prompt,
      hint: languageMode === 'Tamil' ? 'பின்தொடர் கேள்வி' : 'Follow-up',
      insert: prompt,
    }))
    return [...modes, ...prompts]
  }, [languageMode, extraPrompts])

  return (
    <div className="composer-suggestions">
      <Command className="suggestion-command" label="Composer suggestions">
        <Command.List className="suggestion-list">
          {suggestions.map((suggestion) => (
            <Command.Item
              key={suggestion.id}
              value={suggestion.id}
              className="suggestion-item"
              onSelect={() => onPick(suggestion.insert)}
            >
              <Sparkles size={11} color="var(--lime)" />
              <span>{suggestion.label}</span>
              <span className="suggestion-hint">{suggestion.hint}</span>
            </Command.Item>
          ))}
        </Command.List>
      </Command>
    </div>
  )
}
