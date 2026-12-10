import React, { useState } from 'react'
import { Check, Copy, Download, FileEdit, FileText } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { getTranslations } from '../lib/i18n'

interface DraftBlockProps {
  title: string
  content: string
  onOpenDraft?: (title: string, content: string) => void
}

function DraftBlockCard({ title, content, onOpenDraft }: DraftBlockProps) {
  const { languageMode } = useAuth()
  const t = getTranslations(languageMode).markdown
  const [copied, setCopied] = useState(false)

  async function copyDraft() {
    try {
      if (!navigator.clipboard?.writeText) return
      await navigator.clipboard.writeText(content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard write failed or permission denied
    }
  }

  function downloadDraft() {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'vakeel-draft'}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div
      style={{
        margin: '10px 0',
        background: 'var(--surface)',
        border: '1px solid var(--line-lime)',
        borderRadius: 14,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '10px 14px',
          background: 'rgba(215, 243, 106, 0.08)',
          borderBottom: '1px solid rgba(215, 243, 106, 0.16)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileText size={14} color="var(--lime)" aria-hidden="true" />
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>
            {title}
          </span>
          <span className="chip chip-lime">{t.draftBadge}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onOpenDraft && (
            <button
              type="button"
              className="draft-action-btn"
              onClick={() => onOpenDraft(title, content)}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: 'none',
                background: 'var(--lime)',
                color: 'var(--lime-ink)',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <FileEdit size={12} aria-hidden="true" /> {t.editInCanvas}
            </button>
          )}
          <button
            type="button"
            className="draft-action-btn"
            onClick={() => void copyDraft()}
            style={{
              padding: '6px 10px',
              borderRadius: 8,
              border: '1px solid var(--line)',
              background: 'var(--surface-hover)',
              color: 'var(--ink)',
              fontSize: 11,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            {copied ? <Check size={12} color="var(--lime)" aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
            <span>{copied ? t.copied : t.copy}</span>
          </button>
          <button
            type="button"
            className="draft-action-btn draft-action-icon"
            onClick={downloadDraft}
            title={t.downloadTxt}
            aria-label={t.downloadTxt}
            style={{
              padding: '6px 10px',
              borderRadius: 8,
              border: '1px solid var(--line)',
              background: 'var(--surface-hover)',
              color: 'var(--muted)',
              fontSize: 11,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Download size={12} aria-hidden="true" />
          </button>
        </div>
      </div>

      <pre
        style={{
          margin: 0,
          padding: 16,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          fontFamily: 'var(--font-sans)',
          fontSize: 13,
          lineHeight: 1.65,
          color: 'var(--ink)',
          maxHeight: 340,
          overflowY: 'auto',
        }}
      >
        {content}
      </pre>
      <div
        style={{
          padding: '8px 14px',
          borderTop: '1px solid var(--line-subtle)',
          fontSize: 11,
          color: 'var(--muted-dim)',
        }}
      >
        {t.draftDisclaimer}
      </div>
    </div>
  )
}

function CodeBlockCard({ content, lang }: { content: string; lang?: string }) {
  const { languageMode } = useAuth()
  const t = getTranslations(languageMode).markdown
  const [copied, setCopied] = useState(false)

  async function copyCode() {
    try {
      if (!navigator.clipboard?.writeText) return
      await navigator.clipboard.writeText(content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore
    }
  }

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 12,
        background: 'var(--bg-elevated)',
        border: '1px solid var(--line-subtle)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 12px',
          borderBottom: '1px solid var(--line-subtle)',
          fontSize: 11,
          color: 'var(--muted-dim)',
        }}
      >
        <span>{lang || 'text'}</span>
        <button
          type="button"
          onClick={() => void copyCode()}
          aria-label={copied ? t.copied : t.copy}
          style={{
            background: 'none',
            border: 'none',
            color: copied ? 'var(--lime)' : 'var(--muted)',
            cursor: 'pointer',
            fontSize: 11,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '2px 4px',
          }}
        >
          {copied ? <Check size={11} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
          <span>{copied ? t.copied : t.copy}</span>
        </button>
      </div>
      <pre
        style={{
          margin: 0,
          padding: 14,
          overflowX: 'auto',
          fontSize: 12.5,
          lineHeight: 1.55,
          color: 'var(--ink)',
        }}
      >
        <code>{content}</code>
      </pre>
    </div>
  )
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*.*?\*\*|`[^`]+`|\*[^*]+\*)/g)
  return parts.map((p, idx) => {
    if (p.startsWith('**') && p.endsWith('**')) {
      return (
        <strong key={idx} style={{ color: 'var(--ink)', fontWeight: 600 }}>
          {p.slice(2, -2)}
        </strong>
      )
    }
    if (p.startsWith('`') && p.endsWith('`')) {
      return (
        <code
          key={idx}
          style={{
            background: 'rgba(255,255,255,0.08)',
            padding: '1px 5px',
            borderRadius: 5,
            fontSize: '0.92em',
            color: 'var(--lime)',
          }}
        >
          {p.slice(1, -1)}
        </code>
      )
    }
    if (p.startsWith('*') && p.endsWith('*') && p.length > 2) {
      return (
        <em key={idx} style={{ color: 'var(--muted)' }}>
          {p.slice(1, -1)}
        </em>
      )
    }
    return <span key={idx}>{p}</span>
  })
}

export function MarkdownRenderer({
  text,
  onOpenDraft,
}: {
  text: string
  onOpenDraft?: (title: string, content: string) => void
}) {
  const { languageMode } = useAuth()
  const t = getTranslations(languageMode).markdown

  // Split out ```draft ... ``` or ``` ... ``` fenced blocks first
  const segments: { type: 'md' | 'draft' | 'code'; content: string; lang?: string }[] = []
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = fenceRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'md', content: text.slice(lastIndex, match.index) })
    }
    const lang = (match[1] || '').toLowerCase()
    const body = match[2].trim()
    segments.push({
      type: lang === 'draft' ? 'draft' : 'code',
      lang,
      content: body,
    })
    lastIndex = fenceRegex.lastIndex
  }
  if (lastIndex < text.length) {
    segments.push({ type: 'md', content: text.slice(lastIndex) })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {segments.map((seg, sIdx) => {
        if (seg.type === 'draft') {
          const lines = seg.content.split('\n')
          let title = t.defaultDraftTitle
          let body = seg.content
          if (lines[0]?.startsWith('#')) {
            title = lines[0].replace(/^#+\s*/, '').trim()
            body = lines.slice(1).join('\n').trim()
          }
          return (
            <DraftBlockCard
              key={sIdx}
              title={title}
              content={body}
              onOpenDraft={onOpenDraft}
            />
          )
        }

        if (seg.type === 'code') {
          return <CodeBlockCard key={sIdx} content={seg.content} lang={seg.lang} />
        }

        // Render markdown blocks
        const lines = seg.content.split('\n')
        const elements: React.ReactNode[] = []
        let i = 0

        while (i < lines.length) {
          const line = lines[i].trimEnd()
          const trimmed = line.trim()

          if (!trimmed) {
            i++
            continue
          }

          // Headings
          if (trimmed.startsWith('### ')) {
            elements.push(
              <h4
                key={`h3-${i}`}
                style={{
                  margin: '8px 0 2px',
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--lime)',
                }}
              >
                {renderInline(trimmed.slice(4))}
              </h4>
            )
            i++
            continue
          }
          if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
            const headingText = trimmed.replace(/^#+\s*/, '')
            elements.push(
              <h3
                key={`h2-${i}`}
                style={{
                  margin: '10px 0 2px',
                  fontSize: 15.5,
                  fontWeight: 600,
                  color: 'var(--ink)',
                }}
              >
                {renderInline(headingText)}
              </h3>
            )
            i++
            continue
          }

          // Blockquote
          if (trimmed.startsWith('> ')) {
            elements.push(
              <blockquote
                key={`bq-${i}`}
                style={{
                  margin: '4px 0',
                  padding: '8px 12px',
                  borderLeft: '2px solid var(--lime)',
                  background: 'rgba(215, 243, 106, 0.05)',
                  borderRadius: '0 8px 8px 0',
                  fontSize: 13.5,
                  color: 'var(--muted)',
                }}
              >
                {renderInline(trimmed.slice(2))}
              </blockquote>
            )
            i++
            continue
          }

          // Unordered list
          if (/^[-*•]\s+/.test(trimmed)) {
            const items: string[] = []
            while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
              items.push(lines[i].trim().replace(/^[-*•]\s+/, ''))
              i++
            }
            elements.push(
              <ul
                key={`ul-${i}`}
                style={{
                  margin: '2px 0',
                  paddingLeft: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                }}
              >
                {items.map((it, idx) => (
                  <li key={idx} style={{ lineHeight: 1.6 }}>
                    {renderInline(it)}
                  </li>
                ))}
              </ul>
            )
            continue
          }

          // Ordered list
          if (/^\d+\.\s+/.test(trimmed)) {
            const items: string[] = []
            while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
              items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
              i++
            }
            elements.push(
              <ol
                key={`ol-${i}`}
                style={{
                  margin: '2px 0',
                  paddingLeft: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                }}
              >
                {items.map((it, idx) => (
                  <li key={idx} style={{ lineHeight: 1.6 }}>
                    {renderInline(it)}
                  </li>
                ))}
              </ol>
            )
            continue
          }

          // Table
          if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
            const tableRows: string[][] = []
            while (
              i < lines.length &&
              lines[i].trim().startsWith('|') &&
              lines[i].trim().endsWith('|')
            ) {
              const rowStr = lines[i].trim()
              if (!/^\|[\s\-:|]+\|$/.test(rowStr)) {
                tableRows.push(
                  rowStr
                    .slice(1, -1)
                    .split('|')
                    .map((c) => c.trim())
                )
              }
              i++
            }
            if (tableRows.length > 0) {
              const [head, ...bodyRows] = tableRows
              elements.push(
                <div key={`tbl-${i}`} style={{ overflowX: 'auto', margin: '4px 0' }}>
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      fontSize: 12.5,
                    }}
                  >
                    <thead>
                      <tr>
                        {head.map((h, hi) => (
                          <th
                            key={hi}
                            style={{
                              textAlign: 'left',
                              padding: '8px 10px',
                              borderBottom: '1px solid var(--line)',
                              color: 'var(--lime)',
                              fontWeight: 600,
                            }}
                          >
                            {renderInline(h)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {bodyRows.map((row, ri) => (
                        <tr key={ri}>
                          {row.map((cell, ci) => (
                            <td
                              key={ci}
                              style={{
                                padding: '8px 10px',
                                borderBottom: '1px solid var(--line-subtle)',
                                color: 'var(--muted)',
                              }}
                            >
                              {renderInline(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            }
            continue
          }

          // Paragraph
          elements.push(
            <p key={`p-${i}`} style={{ margin: 0, lineHeight: 1.65 }}>
              {renderInline(trimmed)}
            </p>
          )
          i++
        }

        return (
          <div key={sIdx} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {elements}
          </div>
        )
      })}
    </div>
  )
}
