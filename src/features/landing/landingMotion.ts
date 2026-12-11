import type { Transition } from 'framer-motion'

/** Shared enter/spring transition so lazy sections keep the original motion. */
export const SPRING: Transition = { type: 'spring', stiffness: 100, damping: 20 }
