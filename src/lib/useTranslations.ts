import { useMemo } from 'react'
import { useAuthIdentity } from './auth'
import { AppTranslations, getTranslations } from './i18n'

/**
 * The one place components get their copy from.
 *
 * `getTranslations` returns one of two constant objects, so this is already
 * cheap — the memo exists so the reference a component sees only changes when
 * the language mode changes, and so no consumer has to re-derive the object
 * from a raw `languageMode` on every render. It reads the identity context
 * only, so a reply streaming into the cases context never re-renders a
 * consumer of this hook.
 */
export function useTranslations(): AppTranslations {
  const { languageMode } = useAuthIdentity()
  return useMemo(() => getTranslations(languageMode), [languageMode])
}
