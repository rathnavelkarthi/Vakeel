import { Menu as BaseMenu } from '@base-ui/react/menu'
import { Check, ChevronDown, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { useAuthIdentity } from '../../lib/auth'
import { WAKIL_MODES, WakilModeId } from '../../lib/chatApi'
import { getTranslations } from '../../lib/i18n'

interface WakilModeMenuProps {
  side?: 'top' | 'bottom'
  align?: 'start' | 'end'
}

export function WakilModeMenu({
  side = 'bottom',
  align = 'start',
}: WakilModeMenuProps) {
  const { selectedModel, setSelectedModel, languageMode } = useAuthIdentity()
  const t = getTranslations(languageMode)
  const activeMode =
    WAKIL_MODES.find((m) => m.id === selectedModel) || WAKIL_MODES[0]
  const activeLocalized = t.wakilMode.modes[activeMode.id]

  return (
    <BaseMenu.Root>
      <BaseMenu.Trigger
        className="pressable wakil-mode-trigger"
        aria-label={t.wakilMode.switchAriaLabel}
        style={{
          cursor: 'pointer',
          padding: '0 12px',
          minHeight: 38,
          borderRadius: 999,
          border: '1px solid rgba(244, 241, 232, 0.12)',
          background: 'rgba(244, 241, 232, 0.05)',
          color: 'var(--ink)',
          fontSize: 12.5,
          fontWeight: 500,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          whiteSpace: 'nowrap',
        }}
      >
        <Sparkles size={12} color="var(--lime)" />
        <span>{activeLocalized.label}</span>
        <ChevronDown size={12} color="var(--muted-dim)" />
      </BaseMenu.Trigger>

      <BaseMenu.Portal>
        <BaseMenu.Positioner align={align} side={side} sideOffset={14} style={{ zIndex: 85 }}>
          <BaseMenu.Popup className="base-menu-popup">
            <BaseMenu.RadioGroup
              value={selectedModel}
              onValueChange={(val) => {
                const nextId = val as WakilModeId
                setSelectedModel(nextId)
                const chosenLabel = t.wakilMode.modes[nextId]?.label || 'Wakil'
                toast.success(`${t.wakilMode.switchedToastPrefix} ${chosenLabel}`)
              }}
            >
              {WAKIL_MODES.map((m) => {
                const isSelected = m.id === selectedModel
                const localized = t.wakilMode.modes[m.id]
                return (
                  <BaseMenu.RadioItem
                    key={m.id}
                    value={m.id}
                    className="base-menu-item"
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 500,
                          color: 'var(--ink)',
                        }}
                      >
                        {localized.label}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          gap: 6,
                          minWidth: 74,
                          fontSize: 10.5,
                          fontWeight: isSelected ? 600 : 500,
                          color: isSelected ? 'var(--lime)' : 'var(--muted-dim)',
                        }}
                      >
                        <BaseMenu.RadioItemIndicator>
                          <Check size={13} strokeWidth={2.5} color="var(--lime)" />
                        </BaseMenu.RadioItemIndicator>
                        <span>{localized.badge}</span>
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        lineHeight: 1.4,
                        color: 'var(--muted-dim)',
                      }}
                    >
                      {localized.description}
                    </div>
                  </BaseMenu.RadioItem>
                )
              })}
            </BaseMenu.RadioGroup>
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  )
}
