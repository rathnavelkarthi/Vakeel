import React from 'react'
import { Tooltip } from '@base-ui/react/tooltip'

export function VakeelTooltipProvider({
  children,
}: {
  children: React.ReactNode
}) {
  return <Tooltip.Provider delay={280}>{children}</Tooltip.Provider>
}

interface ActionTooltipProps {
  label: string
  children: React.ReactElement
  side?: 'top' | 'bottom' | 'left' | 'right'
}

/**
 * Anchored desktop tooltip powered by @base-ui/react/tooltip (Dropbox Dash pattern).
 */
export function ActionTooltip({
  label,
  children,
  side = 'top',
}: ActionTooltipProps) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner side={side} sideOffset={8} style={{ zIndex: 120 }}>
          <Tooltip.Popup className="base-tooltip-popup">{label}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
