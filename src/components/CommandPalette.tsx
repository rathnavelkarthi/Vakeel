import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Command } from 'cmdk'
import { toast } from 'sonner'
import {
  ArrowRight,
  FileText,
  Gavel,
  Home,
  Languages,
  MessageSquareText,
  Plus,
  Scale,
  Search,
  ShieldCheck,
  UserRoundPlus,
} from 'lucide-react'
import { useAuth } from '../lib/auth'
import { getTranslations } from '../lib/i18n'

export function openCommandPalette() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('vakeel:open-command'))
  }
}

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const {
    cases,
    createCaseFromPrompt,
    sendUserMessage,
    languageMode,
    setLanguageMode,
  } = useAuth()

  const t = getTranslations(languageMode)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    function onOpenEvent() {
      setOpen(true)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('vakeel:open-command', onOpenEvent)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('vakeel:open-command', onOpenEvent)
    }
  }, [])

  function launchQuickLegalPrompt(promptText: string) {
    setOpen(false)
    const created = createCaseFromPrompt(promptText)
    navigate(`/app/chat/${created.id}`)
    void sendUserMessage(created.id, promptText)
  }

  function toggleLang() {
    const next = languageMode === 'English' ? 'Tamil' : 'English'
    setLanguageMode(next)
    toast.success(getTranslations(next).command.langSwitchedToast)
    setOpen(false)
  }

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label={t.command.dialogLabel}
      className="vakeel-cmdk-dialog"
    >
      <div className="vakeel-cmdk-header">
        <Search size={16} strokeWidth={1.65} color="var(--muted-dim)" aria-hidden="true" />
        <Command.Input
          placeholder={t.command.searchPlaceholder}
          className="vakeel-cmdk-input"
        />
        <kbd className="vakeel-cmdk-kbd">ESC</kbd>
      </div>

      <Command.List className="vakeel-cmdk-list">
        <Command.Empty className="vakeel-cmdk-empty">
          {t.command.empty}
        </Command.Empty>

        <Command.Group heading={t.command.groupWorkspace} className="vakeel-cmdk-group">
          <Command.Item
            className="vakeel-cmdk-item"
            onSelect={() => {
              setOpen(false)
              navigate('/app')
            }}
          >
            <Plus size={15} strokeWidth={1.65} color="var(--lime)" aria-hidden="true" />
            <span>{t.command.newChat}</span>
            <ArrowRight size={13} strokeWidth={1.65} className="vakeel-cmdk-right" aria-hidden="true" />
          </Command.Item>

          <Command.Item className="vakeel-cmdk-item" onSelect={toggleLang}>
            <Languages size={15} strokeWidth={1.65} color="var(--lime)" aria-hidden="true" />
            <span>{t.command.switchLang}</span>
          </Command.Item>

          <Command.Item
            className="vakeel-cmdk-item"
            onSelect={() => {
              setOpen(false)
              navigate('/advocates/join')
            }}
          >
            <UserRoundPlus size={15} strokeWidth={1.65} color="var(--lime)" aria-hidden="true" />
            <span>Lawyer signup</span>
          </Command.Item>

          <Command.Item
            className="vakeel-cmdk-item"
            value="advocates directory panel"
            onSelect={() => {
              setOpen(false)
              navigate('/app/advocates')
            }}
          >
            <Scale size={15} strokeWidth={1.65} color="var(--muted)" aria-hidden="true" />
            <span>Advocate directory</span>
          </Command.Item>

          <Command.Item
            className="vakeel-cmdk-item"
            value="admin dashboard applications review"
            onSelect={() => {
              setOpen(false)
              navigate('/admin')
            }}
          >
            <ShieldCheck size={15} strokeWidth={1.65} color="var(--muted)" aria-hidden="true" />
            <span>Admin dashboard</span>
          </Command.Item>

          <Command.Item
            className="vakeel-cmdk-item"
            onSelect={() => {
              setOpen(false)
              navigate('/')
            }}
          >
            <Home size={15} strokeWidth={1.65} color="var(--muted)" aria-hidden="true" />
            <span>{t.command.goHome}</span>
          </Command.Item>
        </Command.Group>

        <Command.Group heading={t.command.groupStarters} className="vakeel-cmdk-group">
          <Command.Item
            className="vakeel-cmdk-item"
            onSelect={() => launchQuickLegalPrompt(t.command.starterRentPrompt)}
          >
            <FileText size={15} strokeWidth={1.65} color="var(--muted)" aria-hidden="true" />
            <span>{t.command.starterRent}</span>
          </Command.Item>
          <Command.Item
            className="vakeel-cmdk-item"
            onSelect={() => launchQuickLegalPrompt(t.command.starterSalaryPrompt)}
          >
            <Scale size={15} strokeWidth={1.65} color="var(--muted)" aria-hidden="true" />
            <span>{t.command.starterSalary}</span>
          </Command.Item>
          <Command.Item
            className="vakeel-cmdk-item"
            onSelect={() => launchQuickLegalPrompt(t.command.starterChallanPrompt)}
          >
            <Gavel size={15} strokeWidth={1.65} color="var(--muted)" aria-hidden="true" />
            <span>{t.command.starterChallan}</span>
          </Command.Item>
        </Command.Group>

        {cases.length > 0 && (
          <Command.Group heading={t.command.groupCases} className="vakeel-cmdk-group">
            {cases.slice(0, 5).map((c) => (
              <Command.Item
                key={c.id}
                className="vakeel-cmdk-item"
                value={`${c.title} ${c.city} ${c.matter}`}
                onSelect={() => {
                  setOpen(false)
                  navigate(`/app/chat/${c.id}`)
                }}
              >
                <MessageSquareText size={15} strokeWidth={1.65} color="var(--muted)" aria-hidden="true" />
                <span>{c.title}</span>
                <span className="vakeel-cmdk-meta">{c.city}</span>
              </Command.Item>
            ))}
          </Command.Group>
        )}
      </Command.List>
    </Command.Dialog>
  )
}
