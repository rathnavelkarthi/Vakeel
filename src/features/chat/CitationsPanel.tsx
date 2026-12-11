import { useMemo, useState } from 'react'
import { ChevronDown, Scale } from 'lucide-react'
import type { ChatMessage } from '../../data/mockData'
import './chat.css'

interface CitationsPanelProps {
  messages: readonly ChatMessage[]
}

/**
 * Collapsible right-rail summary of the citations chatApi already attached to
 * completed messages. It starts collapsed on /app and never introduces a
 * second live log region.
 */
export function CitationsPanel({ messages }: CitationsPanelProps) {
  const [open, setOpen] = useState(false)

  // Dedupe while preserving the order the statutes appeared in the thread.
  const citations = useMemo(() => {
    const seen = new Set<string>()
    const unique: string[] = []
    for (const message of messages) {
      for (const citation of message.citations || []) {
        if (!seen.has(citation)) {
          seen.add(citation)
          unique.push(citation)
        }
      }
    }
    return unique
  }, [messages])

  if (citations.length === 0) return null

  return (
    <section className="citations-panel" aria-label="Statutory citations">
      <button
        type="button"
        className="citations-toggle"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="citations-heading">
          <Scale size={12} color="var(--lime)" />
          <span>Citations</span>
          <span className="citations-count">{citations.length}</span>
        </span>
        <ChevronDown
          size={13}
          style={{
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 150ms var(--ease-out)',
          }}
        />
      </button>

      {open && (
        <div className="citations-list">
          {citations.map((citation) => (
            <div key={citation} className="citations-item">
              {citation}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
