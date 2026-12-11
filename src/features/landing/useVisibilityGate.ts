import { useEffect, useRef, useState } from 'react'

/**
 * Perpetual animations run only while their host is on screen AND the tab is
 * visible. Reduced-motion is handled by callers so content is never removed.
 * The hook only toggles a boolean state; it never touches DOM structure and
 * never logs from a fallback path.
 */
export function useVisibilityGate<T extends Element>(enabled = true) {
  const ref = useRef<T | null>(null)
  const [active, setActive] = useState(false)

  useEffect(() => {
    if (!enabled) {
      setActive(false)
      return
    }
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return

    let inView = false
    let tabVisible = !document.hidden
    const sync = () => setActive(inView && tabVisible)

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === el) inView = entry.isIntersecting
        }
        sync()
      },
      { threshold: 0 }
    )
    observer.observe(el)

    const onVisibilityChange = () => {
      tabVisible = !document.hidden
      sync()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [enabled])

  return { ref, active }
}
