import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { toast } from 'sonner'
import {
  BookOpen,
  Check,
  ChevronLeft,
  FileText,
  FolderOpen,
  Languages,
  LogOut,
  Menu,
  PanelRight,
  Pencil,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { useAuth } from '../lib/auth'
import { groupCasesBySection } from '../lib/chatHelpers'
import { getTranslations } from '../lib/i18n'
import { BrandMark } from './BrandMark'
import { AmbientBackdrop } from './AmbientBackdrop'
import { openCommandPalette } from './CommandPalette'
import { ActionTooltip, VakeelTooltipProvider } from './open-source/BaseUiTooltip'
import '../styles/app.css'

interface AppShellProps {
  headerTitle: string
  headerStatus: string
  backTo?: string
  onShare?: () => void
  contextPanel: React.ReactNode
  forceContextOpen?: boolean
  defaultDesktopCollapsed?: boolean
  onContextToggle?: (open: boolean) => void
  backdropActive?: boolean
  children: React.ReactNode
}

export function AppShell({
  headerTitle,
  headerStatus,
  backTo = '/',
  onShare,
  contextPanel,
  forceContextOpen,
  defaultDesktopCollapsed = false,
  onContextToggle,
  backdropActive = false,
  children,
}: AppShellProps) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const {
    user,
    cases,
    activeCaseId,
    setActiveCaseId,
    renameCase,
    deleteCase,
    languageMode,
    toggleLanguage,
    isAdmin,
    logout,
  } = useAuth()

  const t = getTranslations(languageMode)

  const [railOpen, setRailOpen] = useState(false)
  const [mobileCtxOpen, setMobileCtxOpen] = useState(false)
  const [desktopCtxCollapsed, setDesktopCtxCollapsed] = useState(
    defaultDesktopCollapsed
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const ctxOpen = forceContextOpen ?? mobileCtxOpen

  function setCtxOpen(next: boolean) {
    setMobileCtxOpen(next)
    if (next) setDesktopCtxCollapsed(false)
    onContextToggle?.(next)
  }

  function showToast(msg: string) {
    toast.success(msg)
  }

  // Keyboard Escape: close drawers / inline editing / delete confirmation
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setRailOpen(false)
        setCtxOpen(false)
        setEditingId(null)
        setConfirmDeleteId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  function handleShare() {
    if (onShare) {
      onShare()
      showToast(t.shell.copiedLinkToast)
      return
    }
    try {
      const write = navigator.clipboard?.writeText(window.location.href)
      if (!write) {
        toast.error(t.shell.clipboardUnavailableToast)
        return
      }
      write.then(
        () => showToast(t.shell.copiedLinkToast),
        () => toast.error(t.shell.copyFailedToast)
      )
    } catch {
      toast.error(t.shell.copyFailedToast)
    }
  }

  function handleLanguageToggle() {
    const next = languageMode === 'English' ? 'Tamil' : 'English'
    toggleLanguage()
    showToast(getTranslations(next).shell.languageSwitchedToast)
  }

  function commitRename(caseId: string) {
    if (editDraft.trim()) renameCase(caseId, editDraft)
    setEditingId(null)
  }

  const filteredCases = cases.filter((c) => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return true
    return (
      c.title.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.matter.toLowerCase().includes(q)
    )
  })

  const grouped = groupCasesBySection(filteredCases).map((g) => ({
    ...g,
    label:
      g.label === 'Today'
        ? t.shell.today
        : g.label === 'Previous'
        ? t.shell.previous
        : g.label,
  }))
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'G'

  const panelLabel =
    languageMode === 'Tamil'
      ? desktopCtxCollapsed
        ? 'பலகையைக் காட்டு'
        : 'பலகை'
      : desktopCtxCollapsed
      ? 'Show panel'
      : 'Panel'
  const fileLabel = languageMode === 'Tamil' ? 'கோப்பு' : 'File'
  const closePanelLabel = languageMode === 'Tamil' ? 'மூடு' : 'Close'

  return (
    <VakeelTooltipProvider>
      <div className="app-shell" data-language-mode={languageMode}>
        <a href="#main-content" className="skip-link">
          {t.shell.skipToContent}
        </a>

        <div
          className={clsx('drawer-backdrop', (railOpen || ctxOpen) && 'open')}
          onClick={() => {
            setRailOpen(false)
            setCtxOpen(false)
          }}
          aria-hidden="true"
        />

        {/* App Rail Aside */}
        <aside
          className={clsx('app-rail', railOpen && 'open')}
          aria-label={t.shell.openMenu}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '2px 4px',
            }}
          >
            <BrandMark to="/" size={17} />
            <button
              type="button"
              className="mobile-only-btn pressable app-rail-close-btn"
              onClick={() => setRailOpen(false)}
              aria-label={t.shell.closeMenu}
            >
              <X size={16} />
            </button>
          </div>

          {/* Top-level actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button
              type="button"
              className="pressable app-sidebar-action app-sidebar-new-chat"
              onClick={() => {
                setRailOpen(false)
                navigate('/app')
              }}
              style={{
                width: '100%',
                borderRadius: 10,
                border: 'none',
                background: 'rgba(244,241,232,0.08)',
                color: 'var(--ink)',
                fontSize: 13,
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                cursor: 'pointer',
              }}
            >
              <Plus size={14} color="var(--lime)" />
              <span>{t.shell.newChat}</span>
            </button>

            <Link
              to="/app/search-law"
              onClick={() => setRailOpen(false)}
              className="pressable app-sidebar-action app-sidebar-search-law"
              style={{
                padding: '0 10px',
                borderRadius: 9,
                border: '1px solid transparent',
                background: 'transparent',
                color: 'var(--muted)',
                fontSize: 12.5,
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <BookOpen size={13} color="var(--muted-dim)" />
                <span>{t.shell.searchLaw}</span>
              </span>
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setRailOpen(false)}
                className="pressable app-sidebar-action app-sidebar-admin"
                style={{
                  padding: '0 10px',
                  borderRadius: 9,
                  border: '1px solid transparent',
                  background: 'transparent',
                  color: 'var(--muted)',
                  fontSize: 12.5,
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={13} color="var(--lime)" />
                  <span>{t.shell.adminDashboard}</span>
                </span>
              </Link>
            )}
          </div>

          {/* Search Chats */}
          <div className="search-box">
            <Search size={13} color="var(--muted-dim)" aria-hidden="true" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.shell.searchChatsPlaceholder}
              aria-label={t.shell.searchChatsPlaceholder}
              style={{
                flex: 1,
                minWidth: 0,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--ink)',
                fontSize: 12.5,
              }}
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t.shell.clearSearch}
                className="search-clear-btn pressable"
              >
                <X size={12} />
              </button>
            ) : (
              <ActionTooltip label={t.shell.openPaletteTooltip} side="right">
                <button
                  type="button"
                  onClick={openCommandPalette}
                  aria-label={t.shell.openPaletteTooltip}
                  className="kbd-badge pressable"
                  style={{ cursor: 'pointer', flexShrink: 0 }}
                >
                  ⌘K
                </button>
              </ActionTooltip>
            )}
          </div>

          {/* Grouped Chat History */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              paddingRight: 2,
            }}
          >
            {grouped.map((group) => (
              <div key={group.label} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: 'var(--muted-dim)',
                    padding: '0 8px 3px',
                  }}
                >
                  {group.label}
                </div>

                {group.items.map((c) => {
                  const active =
                    c.id === activeCaseId && pathname.startsWith('/app/chat')
                  const isEditing = editingId === c.id
                  const isConfirmingDelete = confirmDeleteId === c.id
                  return (
                    <div
                      key={c.id}
                      className="case-row"
                      style={{
                        border: isConfirmingDelete
                          ? '1px solid rgba(230, 167, 167, 0.35)'
                          : '1px solid transparent',
                        background: isConfirmingDelete
                          ? 'rgba(230, 167, 167, 0.06)'
                          : active
                          ? 'rgba(244, 241, 232, 0.075)'
                          : 'transparent',
                      }}
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault()
                            commitRename(c.id)
                          }}
                          style={{
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '5px 8px',
                          }}
                        >
                          <input
                            autoFocus
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            onBlur={() => commitRename(c.id)}
                            aria-label={t.shell.renameChat}
                            style={{
                              flex: 1,
                              minWidth: 0,
                              height: 28,
                              borderRadius: 6,
                              border: '1px solid var(--line-lime)',
                              background: 'var(--bg-elevated)',
                              color: 'var(--ink)',
                              padding: '0 8px',
                              fontSize: 12.5,
                            }}
                          />
                          <button
                            type="submit"
                            aria-label={t.shell.renameChat}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--lime)',
                              cursor: 'pointer',
                              padding: 4,
                            }}
                          >
                            <Check size={13} />
                          </button>
                        </form>
                      ) : isConfirmingDelete ? (
                        <div
                          style={{
                            flex: 1,
                            minWidth: 0,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '6px 6px 6px 10px',
                          }}
                        >
                          <span
                            style={{
                              flex: 1,
                              minWidth: 0,
                              fontSize: 12,
                              color: 'var(--muted)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                            title={`${t.shell.deleteBtn} "${c.title}"?`}
                          >
                            {c.title}
                          </span>
                          <button
                            type="button"
                            className="case-confirm-btn"
                            aria-label={`${t.shell.deleteBtn} ${c.title}`}
                            onClick={() => {
                              deleteCase(c.id)
                              setConfirmDeleteId(null)
                              showToast(t.shell.chatDeletedToast)
                            }}
                            style={{
                              background: 'rgba(230, 167, 167, 0.14)',
                              border: '1px solid rgba(230, 167, 167, 0.45)',
                              color: 'var(--coral)',
                              borderRadius: 6,
                              padding: '6px 10px',
                              fontSize: 11.5,
                              fontWeight: 600,
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            {t.shell.deleteBtn}
                          </button>
                          <button
                            type="button"
                            className="case-confirm-btn"
                            aria-label={`${t.shell.cancelBtn} ${c.title}`}
                            onClick={() => setConfirmDeleteId(null)}
                            style={{
                              background: 'transparent',
                              border: '1px solid var(--line)',
                              color: 'var(--muted)',
                              borderRadius: 6,
                              padding: '6px 10px',
                              fontSize: 11.5,
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            {t.shell.cancelBtn}
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="case-row-open-btn"
                            onClick={() => {
                              setActiveCaseId(c.id)
                              setConfirmDeleteId(null)
                              setRailOpen(false)
                              navigate(`/app/chat/${c.id}`)
                            }}
                            style={{
                              flex: 1,
                              minWidth: 0,
                              textAlign: 'left',
                              padding: '9px 6px 9px 10px',
                              border: 'none',
                              background: 'transparent',
                              color: active ? 'var(--ink)' : 'var(--muted)',
                              cursor: 'pointer',
                            }}
                          >
                            <div
                              style={{
                                fontSize: 13,
                                fontWeight: active ? 600 : 400,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {c.title}
                            </div>
                          </button>

                          <div
                            className="case-row-actions"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              paddingRight: 4,
                            }}
                          >
                            <button
                              type="button"
                              title={t.shell.renameChat}
                              aria-label={`${t.shell.renameChat} ${c.title}`}
                              onClick={() => {
                                setConfirmDeleteId(null)
                                setEditingId(c.id)
                                setEditDraft(c.title)
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--muted-dim)',
                                width: 28,
                                height: 28,
                                borderRadius: 7,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Pencil size={12} />
                            </button>
                            <button
                              type="button"
                              title={t.shell.deleteChat}
                              aria-label={`${t.shell.deleteChat} ${c.title}`}
                              onClick={() => {
                                setEditingId(null)
                                setConfirmDeleteId(c.id)
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--muted-dim)',
                                width: 28,
                                height: 28,
                                borderRadius: 7,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            ))}

            {filteredCases.length === 0 && (
              <div style={{ fontSize: 12, color: 'var(--muted-dim)', padding: '8px 8px' }}>
                {t.shell.noMatchingChats}
              </div>
            )}
          </div>

          {/* Clean User Profile Footer (Guest-friendly local persistence) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              paddingTop: 10,
              borderTop: '1px solid var(--line-subtle)',
            }}
          >
            <button
              type="button"
              className="app-sidebar-action"
              onClick={() => {
                setRailOpen(false)
                navigate(user ? '/profile-setup' : '/login')
              }}
              style={{
                flex: 1,
                minWidth: 0,
                background: 'none',
                border: 'none',
                padding: '4px 2px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  background: 'var(--surface-hover)',
                  border: '1px solid var(--line-lime)',
                  color: 'var(--ink)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 12,
                  fontWeight: 600,
                  flexShrink: 0,
                }}
              >
                {initial}
              </span>
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: 'var(--ink)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {user ? user.name : t.shell.guestWorkspace}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted-dim)' }}>
                  {user ? user.plan : t.shell.savedInBrowser}
                </div>
              </div>
            </button>

            {user ? (
              <button
                type="button"
                className="pressable app-sidebar-action app-sidebar-icon-action"
                onClick={() => {
                  logout()
                  navigate('/login')
                }}
                title={t.shell.signOut}
                aria-label={t.shell.signOut}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--muted-dim)',
                  cursor: 'pointer',
                  padding: 8,
                  borderRadius: 8,
                  justifyContent: 'center',
                }}
              >
                <LogOut size={14} />
              </button>
            ) : (
              <Link
                to="/login"
                className="app-sidebar-action"
                onClick={() => setRailOpen(false)}
                style={{ fontSize: 11.5, color: 'var(--lime)', fontWeight: 600, padding: '6px 4px' }}
              >
                {t.shell.signIn}
              </Link>
            )}
          </div>
        </aside>

        {/* Main Column */}
        <main id="main-content" className="app-main">
          <AmbientBackdrop variant="workspace" active={backdropActive} />
          <header className="app-header">
            <div className="app-header-left">
              <button
                type="button"
                className="mobile-only-btn header-icon-btn pressable"
                onClick={() => setRailOpen(true)}
                aria-label={t.shell.openMenu}
                aria-expanded={railOpen}
              >
                <Menu size={17} />
              </button>

              {pathname !== '/app' && (
                <Link
                  to={backTo}
                  className="app-back-link"
                  aria-label={t.shell.back}
                >
                  <ChevronLeft size={16} />
                </Link>
              )}

              <span className="app-header-title">{headerTitle}</span>

              {headerStatus && (
                <span
                  className="header-status-chip"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 11,
                    fontWeight: 500,
                    color: 'var(--muted-dim)',
                    paddingLeft: 4,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: 'var(--lime)',
                      opacity: 0.78,
                    }}
                  />
                  <span>{headerStatus}</span>
                </span>
              )}
            </div>

            <div className="app-header-right">
              <ActionTooltip label={t.shell.languageTooltipPrefix} side="bottom">
                <button
                  type="button"
                  data-testid="language-toggle-btn"
                  onClick={handleLanguageToggle}
                  className="pressable"
                  style={{
                    cursor: 'pointer',
                    padding: '6px 10px',
                    borderRadius: 999,
                    border:
                      languageMode === 'Tamil'
                        ? '1px solid var(--line-lime)'
                        : '1px solid var(--line-subtle)',
                    background:
                      languageMode === 'Tamil'
                        ? 'rgba(215, 243, 106, 0.1)'
                        : 'rgba(244, 241, 232, 0.04)',
                    color: languageMode === 'Tamil' ? 'var(--lime)' : 'var(--muted)',
                    fontSize: 11.5,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                  aria-label={t.shell.languageToggleAria}
                >
                  <Languages size={12} />
                  <span>{t.shell.languageBadge}</span>
                </button>
              </ActionTooltip>

              {onShare && (
                <ActionTooltip label={t.shell.copyLinkTooltip} side="bottom">
                  <button
                    type="button"
                    onClick={handleShare}
                    className="header-share-btn pressable"
                    style={{
                      cursor: 'pointer',
                      width: 32,
                      height: 32,
                      borderRadius: 999,
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--muted)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    aria-label={t.shell.copyLinkTooltip}
                  >
                    <Share2 size={13} />
                  </button>
                </ActionTooltip>
              )}

              <ActionTooltip label={t.shell.togglePanelTooltip} side="bottom">
                <button
                  type="button"
                  className="desktop-only-btn pressable"
                  onClick={() => setDesktopCtxCollapsed((c) => !c)}
                  aria-expanded={!desktopCtxCollapsed}
                  style={{
                    cursor: 'pointer',
                    padding: '6px 10px',
                    borderRadius: 999,
                    border: 'none',
                    background: 'rgba(244, 241, 232, 0.055)',
                    color: 'var(--muted)',
                    fontSize: 11.5,
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <PanelRight size={12} />
                  <span>{panelLabel}</span>
                </button>
              </ActionTooltip>

              <button
                type="button"
                className="mobile-only-btn chip pressable"
                onClick={() => setCtxOpen(true)}
                aria-expanded={ctxOpen}
                style={{ cursor: 'pointer', padding: '5px 9px' }}
                aria-label={t.shell.togglePanelTooltip}
              >
                <FolderOpen size={12} />
                <span>{fileLabel}</span>
              </button>
            </div>
          </header>

          {children}
        </main>

        {/* Right Context Panel */}
        <aside
          className={clsx(
            'app-context',
            ctxOpen && 'open',
            desktopCtxCollapsed && 'collapsed'
          )}
          aria-label={t.shell.togglePanelTooltip}
        >
          <div
            className="mobile-only-btn"
            style={{ justifyContent: 'flex-end', marginBottom: -8 }}
          >
            <button
              type="button"
              onClick={() => setCtxOpen(false)}
              aria-label={closePanelLabel}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--muted)',
                cursor: 'pointer',
                padding: 8,
                minHeight: 44,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 12,
              }}
            >
              <FileText size={13} /> {closePanelLabel} <X size={15} />
            </button>
          </div>
          {contextPanel}
        </aside>
      </div>
    </VakeelTooltipProvider>
  )
}
