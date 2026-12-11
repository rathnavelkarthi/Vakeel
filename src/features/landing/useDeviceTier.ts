import { useState } from 'react'

export type LandingDeviceTier = 'low' | 'high'

interface NavigatorWithDeviceMemory extends Navigator {
  deviceMemory?: number
}

/**
 * Cheap, one-shot tier sniff used only to degrade expensive visual effects.
 * Missing hardware hints (common in automation) resolve to the high tier so
 * the hero/nav DOM and visuals stay identical to the unmodified page.
 */
function readDeviceTier(): LandingDeviceTier {
  if (typeof navigator === 'undefined') return 'high'
  const nav = navigator as NavigatorWithDeviceMemory
  const memory = nav.deviceMemory
  const cores = nav.hardwareConcurrency
  const low =
    (typeof memory === 'number' && memory <= 4) ||
    (typeof cores === 'number' && cores <= 4)
  return low ? 'low' : 'high'
}

export function useDeviceTier(): LandingDeviceTier {
  const [tier] = useState(readDeviceTier)
  return tier
}
