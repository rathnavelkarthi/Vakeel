import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  BookOpen,
  ChevronDown,
  Clock,
  Plus,
  Scale,
  Search,
  X,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import IPC_SECTIONS_DATA from '../data/ipc-sections.json'

interface IPCSection {
  chapter: number
  chapter_title: string
  Section: number | string
  section_title: string
  section_desc: string
}

const IPC_SECTIONS: IPCSection[] = IPC_SECTIONS_DATA as IPCSection[]

const PAST_CASES_KEY = 'vakeel_past_cases_v1'

interface PastCase {
  id: string
  title: string
  court: string
  year: string
  section: string
  summary: string
  outcome: string
  addedAt: string
}

function loadPastCases(): PastCase[] {
  try {
    const raw = localStorage.getItem(PAST_CASES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function savePastCases(cases: PastCase[]) {
  try {
    localStorage.setItem(PAST_CASES_KEY, JSON.stringify(cases))
  } catch {
    // ignore quota errors
  }
}

const CHAPTERS: { chapter: number; chapter_title: string }[] = (() => {
  const seen = new Set<number>()
  const chapters = IPC_SECTIONS.reduce<{ chapter: number; chapter_title: string }[]>(
    (acc, s) => {
      if (!seen.has(s.chapter)) {
        seen.add(s.chapter)
        acc.push({ chapter: s.chapter, chapter_title: s.chapter_title })
      }
      return acc
    },
    []
  )
  chapters.sort((a, b) => a.chapter - b.chapter)
  return chapters
})()

export function SearchLawPage() {
  const [query, setQuery] = useState('')
  const [selectedChapter, setSelectedChapter] = useState<number | 'all'>('all')
  const [activeTab, setActiveTab] = useState<'sections' | 'cases'>('sections')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [pastCases, setPastCases] = useState<PastCase[]>(loadPastCases())
  const [caseForm, setCaseForm] = useState<{
    title: string
    court: string
    year: string
    section: string
    summary: string
    outcome: string
  }>({ title: '', court: '', year: '', section: '', summary: '', outcome: '' })
  const [openCaseForm, setOpenCaseForm] = useState(false)

  useEffect(() => {
    savePastCases(pastCases)
  }, [pastCases])

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase()
    return IPC_SECTIONS.filter((s) => {
      const byChapter =
        selectedChapter === 'all' || s.chapter === selectedChapter
      if (!byChapter) return false
      if (!q) return true
      const haystack = [
        String(s.Section),
        s.section_title,
        s.section_desc,
        s.chapter_title,
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [query, selectedChapter])

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return pastCases
    return pastCases.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.court.toLowerCase().includes(q) ||
        c.section.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q)
    )
  }, [query, pastCases])

  const addPastCase = useCallback(() => {
    const {
      title,
      court,
      year,
      section,
      summary,
      outcome,
    } = caseForm
    if (!title.trim() || !summary.trim()) {
      toast.error('Please fill in the case title and summary.')
      return
    }
    const next: PastCase = {
      id: `case-${Date.now()}`,
      title: title.trim(),
      court: court.trim(),
      year: year.trim(),
      section: section.trim(),
      summary: summary.trim(),
      outcome: outcome.trim(),
      addedAt: new Date().toISOString(),
    }
    setPastCases((prev) => [next, ...prev])
    setCaseForm({ title: '', court: '', year: '', section: '', summary: '', outcome: '' })
    setOpenCaseForm(false)
    toast.success('Past case added to archive')
  }, [caseForm, setPastCases])

  const contextPanel = (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.1em',
            color: 'var(--muted-dim)',
          }}
        >
          SOURCE
        </span>
        <span className="chip">OPEN · MIT</span>
      </div>

      <div
        style={{
          background: 'var(--surface-card)',
          border: '1px solid var(--line)',
          borderRadius: 14,
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.1em', color: 'var(--muted-dim)' }}>
          LAW DATABASE
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>
            Indian Penal Code, 1860
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted-dim)', marginTop: 2 }}>
            {IPC_SECTIONS.length} sections across{' '}
            {new Set(IPC_SECTIONS.map((s) => s.chapter)).size} chapters
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            paddingTop: 8,
            borderTop: '1px solid var(--line-subtle)',
            fontSize: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--muted-dim)' }}>Source</span>
            <span>
              civictech-India / Indian-Law-Penal-Code-Json
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--muted-dim)' }}>License</span>
            <span style={{ color: 'var(--ink)' }}>MIT</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--muted-dim)' }}>Format</span>
            <span>JSON (client-side)</span>
          </div>
        </div>
      </div>

      <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.1em', color: 'var(--muted-dim)', marginTop: 6 }}>
        NOTE
      </div>
      <div
        style={{
          background: 'rgba(244, 241, 232, 0.04)',
          border: '1px solid var(--line-subtle)',
          borderRadius: 12,
          padding: 12,
          fontSize: 11.5,
          color: 'var(--muted)',
          lineHeight: 1.55,
        }}
      >
        Legal information, not formal legal advice. The IPC was replaced by the
        Bharatiya Nyaya Sanhita (BNS) for new offences from 1 July 2024; IPC still
        governs offences committed before that date. Past cases are saved only in
        this browser and are not shared with anyone.
      </div>
    </>
  )

  return (
    <AppShell
      headerTitle="Search Law — IPC Archive"
      headerStatus={`${filteredSections.length} SECTIONS`}
      backTo="/app"
      contextPanel={contextPanel}
    >
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px 20px 40px' }}>
        <div
          style={{
            maxWidth: 920,
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {/* Page header */}
          <div>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 10.5,
                fontWeight: 600,
                letterSpacing: '0.12em',
                color: 'var(--muted)',
                marginBottom: 6,
              }}
            >
              LAW ARCHIVE · OPEN SOURCE
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1
                style={{
                  margin: 0,
                  fontWeight: 600,
                  fontSize: 'clamp(26px, 3.6vw, 36px)',
                  lineHeight: 1.14,
                  letterSpacing: '-0.03em',
                  color: 'var(--ink)',
                }}
              >
                Search Law
              </h1>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 6,
                  border: '1px solid var(--line)',
                  background: 'var(--surface-card)',
                  fontSize: 11,
                  color: 'var(--muted-dim)',
                }}
              >
                IPC · Criminal Law
              </span>
            </div>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: 13.5,
                lineHeight: 1.55,
                color: 'var(--muted)',
                maxWidth: 700,
              }}
            >
              Browse all Indian Penal Code sections, search by section number, title,
              chapter, or keyword. Contribute past cases so others can find them.
            </p>
          </div>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Archive view"
            style={{
              display: 'flex',
              gap: 1,
              borderBottom: '1px solid var(--line-subtle)',
              paddingBottom: 2,
            }}
          >
            <button
              role="tab"
              aria-selected={activeTab === 'sections'}
              onClick={() => setActiveTab('sections')}
              style={{
                padding: '8px 14px',
                fontSize: 12.5,
                fontWeight: 600,
                color:
                  activeTab === 'sections' ? 'var(--lime)' : 'var(--muted)',
                borderBottom:
                  activeTab === 'sections'
                    ? '2px solid var(--lime)'
                    : '2px solid transparent',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <Scale size={13} color="var(--muted-dim)" style={{ marginRight: 6 }} />
              Law Sections
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'cases'}
              onClick={() => setActiveTab('cases')}
              style={{
                padding: '8px 14px',
                fontSize: 12.5,
                fontWeight: 600,
                color: activeTab === 'cases' ? 'var(--lime)' : 'var(--muted)',
                borderBottom:
                  activeTab === 'cases'
                    ? '2px solid var(--lime)'
                    : '2px solid transparent',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <BookOpen size={13} color="var(--muted-dim)" style={{ marginRight: 6 }} />
              Past Cases
            </button>
          </div>

          {/* Search bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: 0,
              minHeight: 44,
              borderRadius: 10,
              background: 'rgba(244, 241, 232, 0.05)',
              border: '1px solid transparent',
            }}
          >
            <Search size={13} color="var(--muted-dim)" aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                activeTab === 'sections'
                  ? 'Search sections by number, title, chapter…'
                  : 'Search past cases by title, court, section…'
              }
              aria-label="Search law archive"
              style={{
                flex: 1,
                minWidth: 0,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--ink)',
                fontSize: 13,
                padding: '0 8px',
              }}
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="pressable"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  border: 'none',
                  background: 'rgba(255,255,255,0.05)',
                  color: 'var(--muted-dim)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={12} />
              </button>
            ) : null}
          </div>

          {activeTab === 'sections' ? (
            <>
              {/* Chapter filters */}
              <div
                role="group"
                aria-label="Filter by chapter"
                style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}
              >
                <button
                  type="button"
                  aria-pressed={selectedChapter === 'all'}
                  onClick={() => setSelectedChapter('all')}
                  className="pressable"
                  style={{
                    minHeight: 36,
                    padding: '5px 12px',
                    borderRadius: 999,
                    border:
                      selectedChapter === 'all'
                        ? '1px solid var(--line-lime)'
                        : '1px solid var(--line-subtle)',
                    background: selectedChapter === 'all'
                      ? 'rgba(215, 243, 106, 0.12)'
                      : 'transparent',
                    color: selectedChapter === 'all' ? 'var(--lime)' : 'var(--muted-dim)',
                    fontSize: 11.5,
                    fontWeight: selectedChapter === 'all' ? 600 : 500,
                    cursor: 'pointer',
                  }}
                >
                  All chapters
                </button>
                {CHAPTERS.map((c) => (
                  <button
                    key={c.chapter}
                    type="button"
                    aria-pressed={selectedChapter === c.chapter}
                    onClick={() => setSelectedChapter(c.chapter)}
                    className="pressable"
                    style={{
                      minHeight: 36,
                      padding: '5px 12px',
                      borderRadius: 999,
                      border:
                        selectedChapter === c.chapter
                          ? '1px solid var(--line-lime)'
                          : '1px solid var(--line-subtle)',
                      background: selectedChapter === c.chapter
                        ? 'rgba(215, 243, 106, 0.12)'
                        : 'transparent',
                      color: selectedChapter === c.chapter ? 'var(--lime)' : 'var(--muted-dim)',
                      fontSize: 11.5,
                      fontWeight: selectedChapter === c.chapter ? 600 : 500,
                      cursor: 'pointer',
                    }}
                  >
                    {c.chapter_title}
                  </button>
                ))}
              </div>

              <div style={{ marginTop: 10 }}>
                {filteredSections.length === 0 ? (
                  <div
                    style={{
                      background: 'var(--surface-card)',
                      border: '1px solid var(--line)',
                      borderRadius: 16,
                      padding: 32,
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <Search size={24} color="var(--muted-dim)" aria-hidden="true" />
                    <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>
                      No matching sections
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--muted-dim)', maxWidth: 420 }}>
                      Try a different keyword, clear the search, or switch chapters.
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                      gap: 12,
                    }}
                  >
                    {filteredSections.map((s) => {
                      const open = expandedId === sectionKey(s)
                      return (
                        <div
                          key={sectionKey(s)}
                          style={{
                            background: 'var(--surface-card)',
                            border: '1px solid var(--line)',
                            borderRadius: 14,
                            padding: 0,
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            transition: 'border-color 150ms ease',
                          }}
                          onMouseEnter={() => undefined}
                        >
                          <div
                            style={{
                              padding: '12px 14px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                            }}
                            onClick={() =>
                              setExpandedId(
                                open ? null : sectionKey(s)
                              )
                            }
                          >
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                              <span
                                style={{
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: 14,
                                  fontWeight: 700,
                                  color: 'var(--lime)',
                                  letterSpacing: '-0.02em',
                                }}
                              >
                                {`§${s.Section}`}
                              </span>
                              <span
                                style={{
                                  fontSize: 10.5,
                                  fontWeight: 600,
                                  color: 'var(--muted-dim)',
                                  letterSpacing: '0.05em',
                                  textTransform: 'uppercase',
                                }}
                              >
                                {s.chapter_title}
                              </span>
                            </div>
                            <span
                              style={{
                                fontSize: 12,
                                color: open ? 'var(--lime)' : 'var(--muted-dim)',
                                transition: 'transform 150ms ease',
                                transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
                              }}
                            >
                              <ChevronDown size={12} />
                            </span>
                          </div>
                          <div
                            style={{
                              padding: '0 14px 12px',
                              fontSize: 13.5,
                              fontWeight: 600,
                              color: 'var(--ink)',
                              lineHeight: 1.4,
                              display: '-webkit-box',
                              WebkitLineClamp: open ? 'unset' : 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: open ? 'visible' : 'hidden',
                            }}
                          >
                            {s.section_title}
                          </div>
                          {open && (
                            <div
                              style={{
                                padding: '0 14px 10px',
                                borderTop: '1px solid var(--line-subtle)',
                              }}
                            >
                              <div
                                style={{
                                  fontSize: 11.5,
                                  color: 'var(--muted)',
                                  lineHeight: 1.6,
                                  whiteSpace: 'pre-wrap',
                                }}
                              >
                                {s.section_desc}
                              </div>
                              <div style={{ marginTop: 8, padding: 8, borderRadius: 8, background: 'rgba(244,241,232,0.04)', fontSize: 11, color: 'var(--muted-dim)' }}>
                                <Clock size={10} style={{ marginRight: 6, verticalAlign: '-1px' }} />
                                Chapter {s.chapter} · {s.chapter_title}
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
                <div
                  style={{
                    marginTop: 8,
                    fontSize: 12,
                    color: 'var(--muted-dim)',
                    textAlign: 'center',
                  }}
                >
                  § symbol = IPC section number · Click any section to read the full text
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Past Cases tab */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  marginBottom: 10,
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>
                  Contributed past cases
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--muted-dim)' }}>
                  {pastCases.length} saved in this browser
                </div>
                <button
                  type="button"
                  onClick={() => setOpenCaseForm(true)}
                  className="pressable"
                  style={{
                    minHeight: 36,
                    padding: '6px 14px',
                    borderRadius: 999,
                    border: '1px solid var(--line-lime)',
                    background: 'rgba(215, 243, 106, 0.1)',
                    color: 'var(--lime)',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Plus size={12} /> Add a case
                </button>
              </div>

              {/* Add case form */}
              {openCaseForm && (
                <div
                  style={{
                    background: 'var(--surface-card)',
                    border: '1px solid var(--line)',
                    borderRadius: 14,
                    padding: 16,
                    marginBottom: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: '0.08em', color: 'var(--muted-dim)', textTransform: 'uppercase' }}>
                    Submit a past case
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--muted-dim)', marginBottom: 4 }}>
                        Case title
                      </div>
                      <input
                        value={caseForm.title}
                        onChange={(e) => setCaseForm({ ...caseForm, title: e.target.value })}
                        placeholder="e.g. State v. Sharma — theft"
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: '1px solid var(--line)',
                          background: 'var(--bg-elevated)',
                          color: 'var(--ink)',
                          fontSize: 12.5,
                        }}
                      />
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--muted-dim)', marginBottom: 4 }}>
                        Court
                      </div>
                      <input
                        value={caseForm.court}
                        onChange={(e) => setCaseForm({ ...caseForm, court: e.target.value })}
                        placeholder="e.g. Delhi High Court"
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: '1px solid var(--line)',
                          background: 'var(--bg-elevated)',
                          color: 'var(--ink)',
                          fontSize: 12.5,
                        }}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--muted-dim)', marginBottom: 4 }}>
                        Year
                      </div>
                      <input
                        value={caseForm.year}
                        onChange={(e) => setCaseForm({ ...caseForm, year: e.target.value })}
                        placeholder="e.g. 2023"
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: '1px solid var(--line)',
                          background: 'var(--bg-elevated)',
                          color: 'var(--ink)',
                          fontSize: 12.5,
                        }}
                      />
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--muted-dim)', marginBottom: 4 }}>
                        IPC Section
                      </div>
                      <input
                        value={caseForm.section}
                        onChange={(e) => setCaseForm({ ...caseForm, section: e.target.value })}
                        placeholder="e.g. 420"
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: '1px solid var(--line)',
                          background: 'var(--bg-elevated)',
                          color: 'var(--ink)',
                          fontSize: 12.5,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--muted-dim)', marginBottom: 4 }}>
                      What happened (summary)
                    </div>
                    <textarea
                      value={caseForm.summary}
                      onChange={(e) => setCaseForm({ ...caseForm, summary: e.target.value })}
                      rows={3}
                      placeholder="Describe the facts and the legal issue…"
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: '1px solid var(--line)',
                        background: 'var(--bg-elevated)',
                        color: 'var(--ink)',
                        fontSize: 12.5,
                        resize: 'vertical',
                      }}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--muted-dim)', marginBottom: 4 }}>
                      Outcome (optional)
                    </div>
                    <input
                      value={caseForm.outcome}
                      onChange={(e) => setCaseForm({ ...caseForm, outcome: e.target.value })}
                      placeholder="e.g. Convicted / Acquitted / Settled"
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: '1px solid var(--line)',
                        background: 'var(--bg-elevated)',
                        color: 'var(--ink)',
                        fontSize: 12.5,
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                    <button
                      type="button"
                      onClick={() => setOpenCaseForm(false)}
                      className="pressable"
                      style={{
                        minHeight: 38,
                        padding: '0 16px',
                        borderRadius: 999,
                        border: '1px solid var(--line)',
                        background: 'transparent',
                        color: 'var(--muted)',
                        fontSize: 12.5,
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={addPastCase}
                      className="pressable"
                      style={{
                        minHeight: 38,
                        padding: '0 20px',
                        borderRadius: 999,
                        border: 'none',
                        background: 'var(--lime)',
                        color: 'var(--lime-ink)',
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Save case
                    </button>
                  </div>
                </div>
              )}

              <div style={{ marginTop: 4 }}>
                {filteredCases.length === 0 ? (
                  <div
                    style={{
                      background: 'var(--surface-card)',
                      border: '1px solid var(--line)',
                      borderRadius: 16,
                      padding: 32,
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <BookOpen size={24} color="var(--muted-dim)" aria-hidden="true" />
                    <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>
                      No past cases yet
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--muted-dim)', maxWidth: 420 }}>
                      Be the first to add a past case. It will be saved in this browser
                      and appear here for anyone to find.
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                      gap: 12,
                    }}
                  >
                    {filteredCases.map((c) => (
                      <div
                        key={c.id}
                        style={{
                          background: 'var(--surface-card)',
                          border: '1px solid var(--line)',
                          borderRadius: 14,
                          padding: 14,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: 12.5,
                              fontWeight: 700,
                              color: 'var(--ink)',
                            }}
                          >
                            {c.title}
                          </span>
                          {c.section && (
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 600,
                                color: 'var(--lime)',
                                border: '1px solid var(--line-lime)',
                                borderRadius: 6,
                                padding: '1px 6px',
                                background: 'rgba(215, 243, 106, 0.1)',
                              }}
                            >
                              §{c.section}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--muted-dim)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                          <span>{c.court}</span>
                          <span>{c.year}</span>
                          <span>{new Date(c.addedAt).toLocaleDateString()}</span>
                        </div>
                        <div
                          style={{
                            fontSize: 12.5,
                            color: 'var(--muted)',
                            lineHeight: 1.55,
                            marginTop: 4,
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {c.summary}
                        </div>
                        {c.outcome && (
                          <div style={{ fontSize: 11, color: 'var(--muted-dim)', marginTop: 6 }}>
                            Outcome: {c.outcome}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </AppShell>
  )
}

function sectionKey(s: IPCSection): string {
  return `s-${s.chapter}-${s.Section}`
}

export default SearchLawPage
