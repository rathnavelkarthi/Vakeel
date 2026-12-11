import React, { useMemo, useState } from 'react'
import { Check, Copy, Download, FileEdit, FileText } from 'lucide-react'
import { useTranslations } from '../lib/useTranslations'

interface DraftBlockProps {
  title: string
  content: string
  onOpenDraft?: (title: string, content: string) => void
}

function DraftBlockCard({ title, content, onOpenDraft }: DraftBlockProps) {
  const t = useTranslations().markdown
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
  const t = useTranslations().markdown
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

/* ------------------------------------------------------------------ *
 * Incremental parse cache                                            *
 * ------------------------------------------------------------------ */

type InlineNodes = React.ReactNode[]

/**
 * One markdown construct, already resolved down to its inline nodes. `key` is
 * the exact string the inline walk produced before, so React keeps seeing the
 * same key for the same source position.
 */
type MdBlock =
  | { kind: 'h4'; key: string; nodes: InlineNodes }
  | { kind: 'h3'; key: string; nodes: InlineNodes }
  | { kind: 'quote'; key: string; nodes: InlineNodes }
  | { kind: 'ul'; key: string; items: InlineNodes[] }
  | { kind: 'ol'; key: string; items: InlineNodes[] }
  | { kind: 'table'; key: string; head: InlineNodes[]; rows: InlineNodes[][] }
  | { kind: 'p'; key: string; nodes: InlineNodes }

type Segment =
  | { type: 'draft'; key: number; lang: string; content: string }
  | { type: 'code'; key: number; lang: string; content: string }
  | { type: 'md'; key: number; blocks: MdBlock[] }

interface ParsedSource {
  source: string
  /** Every segment for `source`, trailing tail included. */
  segments: Segment[]
  /** How many leading segments are already fixed by `source.slice(0, stableEnd)`. */
  stableCount: number
  /** End of the last complete fenced block, or 0 when there is none. */
  stableEnd: number
}

/** Hard ceiling on cached parses, so a long session can never grow unbounded. */
const PARSE_CACHE_LIMIT = 48

const parseCache = new Map<string, ParsedSource>()

/** FNV-1a over the source, prefixed with its length. */
function hashSource(source: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return `${source.length}:${hash >>> 0}`
}

/** Insert at the newest position, then evict oldest-first past the ceiling. */
function rememberParsed(key: string, entry: ParsedSource): void {
  parseCache.delete(key)
  parseCache.set(key, entry)
  while (parseCache.size > PARSE_CACHE_LIMIT) {
    const oldest = parseCache.keys().next().value
    if (oldest === undefined) break
    parseCache.delete(oldest)
  }
}

/**
 * Longest cached parse whose source is a strict prefix of `source`. The fence
 * scan is lazy and left-to-right, so appending text can never move a match
 * that already closed — everything up to that entry's `stableEnd` is decided by
 * characters `source` shares with it.
 */
function findContinuation(source: string): ParsedSource | null {
  let best: ParsedSource | null = null
  for (const entry of parseCache.values()) {
    if (entry.stableEnd === 0) continue
    if (entry.source.length >= source.length) continue
    if (!source.startsWith(entry.source)) continue
    if (best === null || entry.source.length > best.source.length) best = entry
  }
  return best
}

/**
 * The markdown half of the parser, split out of the render so its result can
 * be cached. Block boundaries, keys and inline nodes are computed exactly where
 * the original walk computed them.
 */
function parseMdBlocks(content: string): MdBlock[] {
  const lines = content.split('\n')
  const blocks: MdBlock[] = []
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
      blocks.push({ kind: 'h4', key: `h3-${i}`, nodes: renderInline(trimmed.slice(4)) })
      i++
      continue
    }
    if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      const headingText = trimmed.replace(/^#+\s*/, '')
      blocks.push({ kind: 'h3', key: `h2-${i}`, nodes: renderInline(headingText) })
      i++
      continue
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      blocks.push({ kind: 'quote', key: `bq-${i}`, nodes: renderInline(trimmed.slice(2)) })
      i++
      continue
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: InlineNodes[] = []
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(renderInline(lines[i].trim().replace(/^[-*•]\s+/, '')))
        i++
      }
      blocks.push({ kind: 'ul', key: `ul-${i}`, items })
      continue
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: InlineNodes[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(renderInline(lines[i].trim().replace(/^\d+\.\s+/, '')))
        i++
      }
      blocks.push({ kind: 'ol', key: `ol-${i}`, items })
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
        blocks.push({
          kind: 'table',
          key: `tbl-${i}`,
          head: head.map((h) => renderInline(h)),
          rows: bodyRows.map((row) => row.map((cell) => renderInline(cell))),
        })
      }
      continue
    }

    // Paragraph
    blocks.push({ kind: 'p', key: `p-${i}`, nodes: renderInline(trimmed) })
    i++
  }

  return blocks
}

const FENCE_PATTERN = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g

/**
 * Same segments the renderer used to build inline. An exact source is answered
 * from the cache; a longer source resumes the fence scan from the last closed
 * fence of its cached prefix, so a stream only re-parses its unclosed tail.
 */
function parseMarkdown(source: string): Segment[] {
  const key = hashSource(source)
  const hit = parseCache.get(key)
  if (hit && hit.source === source) {
    rememberParsed(key, hit)
    return hit.segments
  }

  const seed = findContinuation(source)
  const segments: Segment[] = seed ? seed.segments.slice(0, seed.stableCount) : []
  let lastIndex = seed ? seed.stableEnd : 0

  FENCE_PATTERN.lastIndex = lastIndex
  let match: RegExpExecArray | null

  while ((match = FENCE_PATTERN.exec(source)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'md',
        key: segments.length,
        blocks: parseMdBlocks(source.slice(lastIndex, match.index)),
      })
    }
    const lang = (match[1] || '').toLowerCase()
    const body = match[2].trim()
    segments.push({
      type: lang === 'draft' ? 'draft' : 'code',
      key: segments.length,
      lang,
      content: body,
    })
    lastIndex = FENCE_PATTERN.lastIndex
  }

  // Everything pushed so far is settled; only the unclosed tail may still move.
  const stableCount = segments.length
  const stableEnd = lastIndex

  if (lastIndex < source.length) {
    segments.push({
      type: 'md',
      key: segments.length,
      blocks: parseMdBlocks(source.slice(lastIndex)),
    })
  }

  rememberParsed(key, { source, segments, stableCount, stableEnd })
  return segments
}

function renderBlock(block: MdBlock): React.ReactNode {
  switch (block.kind) {
    case 'h4':
      return (
        <h4
          key={block.key}
          style={{
            margin: '8px 0 2px',
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--lime)',
          }}
        >
          {block.nodes}
        </h4>
      )
    case 'h3':
      return (
        <h3
          key={block.key}
          style={{
            margin: '10px 0 2px',
            fontSize: 15.5,
            fontWeight: 600,
            color: 'var(--ink)',
          }}
        >
          {block.nodes}
        </h3>
      )
    case 'quote':
      return (
        <blockquote
          key={block.key}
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
          {block.nodes}
        </blockquote>
      )
    case 'ul':
      return (
        <ul
          key={block.key}
          style={{
            margin: '2px 0',
            paddingLeft: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
          }}
        >
          {block.items.map((it, idx) => (
            <li key={idx} style={{ lineHeight: 1.6 }}>
              {it}
            </li>
          ))}
        </ul>
      )
    case 'ol':
      return (
        <ol
          key={block.key}
          style={{
            margin: '2px 0',
            paddingLeft: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
          }}
        >
          {block.items.map((it, idx) => (
            <li key={idx} style={{ lineHeight: 1.6 }}>
              {it}
            </li>
          ))}
        </ol>
      )
    case 'table':
      return (
        <div key={block.key} style={{ overflowX: 'auto', margin: '4px 0' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: 12.5,
            }}
          >
            <thead>
              <tr>
                {block.head.map((h, hi) => (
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
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, ri) => (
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
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'p':
      return (
        <p key={block.key} style={{ margin: 0, lineHeight: 1.65 }}>
          {block.nodes}
        </p>
      )
  }
}

export function MarkdownRenderer({
  text,
  onOpenDraft,
}: {
  text: string
  onOpenDraft?: (title: string, content: string) => void
}) {
  const t = useTranslations().markdown
  const segments = useMemo(() => parseMarkdown(text), [text])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {segments.map((seg) => {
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
              key={seg.key}
              title={title}
              content={body}
              onOpenDraft={onOpenDraft}
            />
          )
        }

        if (seg.type === 'code') {
          return <CodeBlockCard key={seg.key} content={seg.content} lang={seg.lang} />
        }

        return (
          <div key={seg.key} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {seg.blocks.map((block) => renderBlock(block))}
          </div>
        )
      })}
    </div>
  )
}
