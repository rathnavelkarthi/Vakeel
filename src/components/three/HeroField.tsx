import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { flagEnabled, isAutomation } from '../../lib/flags'

/**
 * Vanilla-three hero field.
 *
 * An instanced, low-contrast lattice of lime points and hairline links that
 * drifts behind the landing hero copy. No post-processing, no shadows, no
 * bloom, no reconciler: the whole thing is one `<canvas>` driven from a
 * single `useEffect`.
 *
 * Two deliberate choices worth knowing about:
 *
 * 1. `three` is pulled in with a dynamic `import()` *inside* the effect,
 *    after the flag guards have already run. The mount site additionally
 *    wraps this module in `React.lazy` + `Suspense`. The upshot is that the
 *    library never reaches the entry chunk and is never even requested while
 *    the flag is off.
 * 2. No code path in this file writes to the console. Every fallback returns
 *    `null` silently, because the end-to-end suite asserts zero console
 *    errors and zero page errors.
 */

type Tier = 0 | 1 | 2 | 3
type ThreeModule = typeof import('./threeCore')
type RendererHandle = InstanceType<ThreeModule['WebGLRenderer']>

/** Device-pixel-ratio ceiling per tier, indexed by tier. */
const TIER_DPR_CAP: readonly number[] = [1, 1, 1.5, 2]
/** Frame-rate ceiling per tier, indexed by tier. */
const TIER_FPS_CAP: readonly number[] = [0, 30, 60, 60]

/** Lowest tier that still renders a canvas; auto-downgrade never goes below. */
const LOWEST_CANVAS_TIER: Tier = 1

const COLS = 26
const ROWS = 16
const POINT_COUNT = COLS * ROWS
const SEGMENT_COUNT = ROWS * (COLS - 1) + (ROWS - 1) * COLS

/** Rolling window used by the auto-downgrade rule. */
const FRAME_WINDOW = 60
/** Rolling-average frame cost above this many ms drops one tier. */
const DOWNGRADE_FRAME_MS = 20

let webgl2Support: boolean | null = null
let resolvedTier: Tier | null = null

/**
 * Capability probe, memoised for the life of the page.
 *
 * This runs *before* `new WebGLRenderer()` on purpose: three's own
 * constructor writes to `console.error` when a context cannot be created, and
 * the brief forbids any log from a fallback path. Probing first means a
 * device without WebGL2 takes the silent CSS-only route instead.
 */
function hasWebGL2(): boolean {
  if (webgl2Support !== null) return webgl2Support

  let supported = false
  if (typeof document !== 'undefined') {
    try {
      supported = document.createElement('canvas').getContext('webgl2') !== null
    } catch {
      supported = false
    }
  }

  webgl2Support = supported
  return supported
}

/**
 * Tier 0 — no WebGL2 (CSS only, no canvas).
 * Tier 1 — `deviceMemory <= 4` or `hardwareConcurrency <= 4` (DPR 1.0, 30 fps).
 * Tier 2 — coarse pointer, i.e. a touch device (DPR <= 1.5, 60 fps).
 * Tier 3 — desktop (DPR <= 2, 60 fps).
 */
function resolveTier(): Tier {
  if (resolvedTier !== null) return resolvedTier

  let tier: Tier = 0
  if (hasWebGL2()) {
    const nav = navigator as Navigator & { deviceMemory?: number }
    const memory = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null
    const cores =
      typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null

    if ((memory !== null && memory <= 4) || (cores !== null && cores <= 4)) {
      tier = 1
    } else {
      const coarse =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches
      tier = coarse ? 2 : 3
    }
  }

  resolvedTier = tier
  return tier
}

/**
 * The accent is read from the `--lime` design token rather than hard-coded,
 * so the field always matches the palette. A missing or non-hex token is
 * treated as "do not render" rather than guessing a colour.
 */
function readLimeToken(): string | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--lime')
    const value = raw.trim()
    return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value : null
  } catch {
    return null
  }
}

/** Guard 4: a throw here is swallowed and becomes a `null` render. */
function createRenderer(
  THREE: ThreeModule,
  canvas: HTMLCanvasElement
): RendererHandle | null {
  try {
    return new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'low-power',
    })
  } catch {
    return null
  }
}

/** Tier 0: a static gradient built from the existing `--lime-a*` tokens. */
function StaticField() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 0,
        backgroundImage: [
          'radial-gradient(60% 48% at 74% 20%, var(--lime-a12) 0%, transparent 72%)',
          'radial-gradient(48% 42% at 22% 80%, var(--lime-a08) 0%, transparent 76%)',
        ].join(', '),
      }}
    />
  )
}

export default function HeroField() {
  const reduced = useReducedMotion()
  const [unavailable, setUnavailable] = useState(false)
  const [contextLost, setContextLost] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!flagEnabled('threeHero')) return
    if (isAutomation()) return
    if (reduced) return
    if (unavailable || contextLost) return
    if (resolveTier() === 0) return

    const canvas = canvasRef.current
    if (!canvas) return

    let cancelled = false
    let release: (() => void) | null = null

    const boot = async () => {
      let handle: RendererHandle | null = null

      try {
        const THREE = await import('./threeCore')
        if (cancelled) return

        const lime = readLimeToken()
        if (!lime) {
          if (!cancelled) setUnavailable(true)
          return
        }

        handle = createRenderer(THREE, canvas)
        if (!handle) {
          if (!cancelled) setUnavailable(true)
          return
        }
        if (cancelled) {
          handle.dispose()
          return
        }

        const renderer = handle
        let tier: Tier = resolveTier()
        if (tier === 0) tier = LOWEST_CANVAS_TIER

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
        camera.position.set(0, 0, 16)
        renderer.setClearColor(0x000000, 0)

        const accent = new THREE.Color(lime)

        const pointGeometry = new THREE.CircleGeometry(0.05, 10)
        const pointMaterial = new THREE.MeshBasicMaterial({
          color: accent,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        })
        const points = new THREE.InstancedMesh(
          pointGeometry,
          pointMaterial,
          POINT_COUNT
        )
        points.frustumCulled = false
        points.instanceMatrix.setUsage(THREE.DynamicDrawUsage)

        const linePositions = new Float32Array(SEGMENT_COUNT * 6)
        const lineAttribute = new THREE.BufferAttribute(linePositions, 3)
        lineAttribute.setUsage(THREE.DynamicDrawUsage)
        const lineGeometry = new THREE.BufferGeometry()
        lineGeometry.setAttribute('position', lineAttribute)
        const lineMaterial = new THREE.LineBasicMaterial({
          color: accent,
          transparent: true,
          opacity: 0.13,
          depthWrite: false,
        })
        const lines = new THREE.LineSegments(lineGeometry, lineMaterial)
        lines.frustumCulled = false

        scene.add(points)
        scene.add(lines)

        // Deterministic pseudo-random jitter, so the lattice is identical on
        // every mount and never needs a `Math.random` in the render path.
        let seed = 1337
        const nextRandom = () => {
          seed = (seed * 1664525 + 1013904223) % 4294967296
          return seed / 4294967296
        }

        const baseX = new Float32Array(POINT_COUNT)
        const baseY = new Float32Array(POINT_COUNT)
        const baseZ = new Float32Array(POINT_COUNT)
        const phase = new Float32Array(POINT_COUNT)
        const radius = new Float32Array(POINT_COUNT)
        const live = new Float32Array(POINT_COUNT * 3)

        for (let row = 0; row < ROWS; row++) {
          for (let col = 0; col < COLS; col++) {
            const index = row * COLS + col
            baseX[index] = ((col + 0.5) / COLS - 0.5) * 30 + (nextRandom() - 0.5) * 0.9
            baseY[index] = ((row + 0.5) / ROWS - 0.5) * 18 + (nextRandom() - 0.5) * 0.9
            baseZ[index] = -3 + (nextRandom() - 0.5) * 4
            phase[index] = nextRandom() * Math.PI * 2
            radius[index] = 0.55 + nextRandom() * 0.75
          }
        }

        const matrixArray = points.instanceMatrix.array as Float32Array
        let cursor = 0

        const link = (a: number, b: number) => {
          linePositions[cursor++] = live[a * 3]
          linePositions[cursor++] = live[a * 3 + 1]
          linePositions[cursor++] = live[a * 3 + 2]
          linePositions[cursor++] = live[b * 3]
          linePositions[cursor++] = live[b * 3 + 1]
          linePositions[cursor++] = live[b * 3 + 2]
        }

        const writeFrame = (time: number) => {
          for (let index = 0; index < POINT_COUNT; index++) {
            const p = phase[index]
            const x = baseX[index] + Math.sin(time * 0.21 + p) * 0.55
            const y = baseY[index] + Math.cos(time * 0.17 + p * 1.3) * 0.45
            const z = baseZ[index] + Math.sin(time * 0.13 + p * 0.7) * 0.8

            live[index * 3] = x
            live[index * 3 + 1] = y
            live[index * 3 + 2] = z

            const s = radius[index] * (0.75 + 0.25 * Math.sin(time * 0.6 + p))
            const o = index * 16
            matrixArray[o] = s
            matrixArray[o + 1] = 0
            matrixArray[o + 2] = 0
            matrixArray[o + 3] = 0
            matrixArray[o + 4] = 0
            matrixArray[o + 5] = s
            matrixArray[o + 6] = 0
            matrixArray[o + 7] = 0
            matrixArray[o + 8] = 0
            matrixArray[o + 9] = 0
            matrixArray[o + 10] = s
            matrixArray[o + 11] = 0
            matrixArray[o + 12] = x
            matrixArray[o + 13] = y
            matrixArray[o + 14] = z
            matrixArray[o + 15] = 1
          }
          points.instanceMatrix.needsUpdate = true

          cursor = 0
          for (let row = 0; row < ROWS; row++) {
            for (let col = 0; col < COLS; col++) {
              const index = row * COLS + col
              if (col + 1 < COLS) link(index, index + 1)
              if (row + 1 < ROWS) link(index, index + COLS)
            }
          }
          lineAttribute.needsUpdate = true
        }

        const applySize = () => {
          const width = Math.max(1, canvas.clientWidth)
          const height = Math.max(1, canvas.clientHeight)
          renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, TIER_DPR_CAP[tier])
          )
          renderer.setSize(width, height, false)
          camera.aspect = width / height
          camera.updateProjectionMatrix()
        }

        let frameHandle = 0
        let previous = 0
        let costSum = 0
        let costSamples = 0
        let onScreen = true
        let pageHidden = document.hidden

        const stopLoop = () => {
          if (frameHandle !== 0) {
            cancelAnimationFrame(frameHandle)
            frameHandle = 0
          }
        }

        const tick: (now: number) => void = (now) => {
          frameHandle = requestAnimationFrame(tick)

          const interval = 1000 / TIER_FPS_CAP[tier]
          if (now - previous < interval - 1) return
          previous = now

          const started = performance.now()
          try {
            writeFrame(now / 1000)
            renderer.render(scene, camera)
          } catch {
            stopLoop()
            if (!cancelled) setUnavailable(true)
            return
          }

          costSum += performance.now() - started
          costSamples += 1
          if (costSamples >= FRAME_WINDOW) {
            const average = costSum / costSamples
            costSum = 0
            costSamples = 0
            // Downgrade only. There is deliberately no upgrade path.
            if (average > DOWNGRADE_FRAME_MS && tier > LOWEST_CANVAS_TIER) {
              tier = (tier - 1) as Tier
              applySize()
            }
          }
        }

        const startLoop = () => {
          if (frameHandle !== 0) return
          previous = performance.now()
          costSum = 0
          costSamples = 0
          frameHandle = requestAnimationFrame(tick)
        }

        const syncLoop = () => {
          if (onScreen && !pageHidden) startLoop()
          else stopLoop()
        }

        const intersection =
          typeof IntersectionObserver === 'function'
            ? new IntersectionObserver(
                (entries) => {
                  for (const entry of entries) onScreen = entry.isIntersecting
                  syncLoop()
                },
                { threshold: 0 }
              )
            : null
        intersection?.observe(canvas)

        const resize =
          typeof ResizeObserver === 'function'
            ? new ResizeObserver(() => {
                applySize()
              })
            : null
        resize?.observe(canvas)

        const onVisibility = () => {
          pageHidden = document.hidden
          syncLoop()
        }
        document.addEventListener('visibilitychange', onVisibility)

        // Guard 5: a lost context unmounts the canvas, which in turn runs the
        // teardown below through the effect cleanup.
        const onContextLost = () => {
          stopLoop()
          if (!cancelled) setContextLost(true)
        }
        canvas.addEventListener('webglcontextlost', onContextLost)

        release = () => {
          stopLoop()
          intersection?.disconnect()
          resize?.disconnect()
          document.removeEventListener('visibilitychange', onVisibility)
          canvas.removeEventListener('webglcontextlost', onContextLost)
          points.dispose()
          pointGeometry.dispose()
          pointMaterial.dispose()
          lineGeometry.dispose()
          lineMaterial.dispose()
          scene.clear()
          renderer.dispose()
        }

        applySize()
        if (cancelled) {
          release()
          return
        }
        syncLoop()
      } catch {
        // `release` already disposes the renderer; only fall back to the bare
        // handle when the failure happened before the teardown was wired up.
        if (release) release()
        else handle?.dispose()
        if (!cancelled) setUnavailable(true)
      }
    }

    void boot()

    return () => {
      cancelled = true
      release?.()
    }
  }, [reduced, unavailable, contextLost])

  // 1. Flag off -> nothing at all.
  if (!flagEnabled('threeHero')) return null
  // 2. Automation -> nothing at all. `flagEnabled` already covers this, but
  //    the explicit check keeps the intent readable at the call site.
  if (isAutomation()) return null
  // 3. Reduced motion, or no WebGL2 -> static CSS gradient, no canvas.
  if (reduced || resolveTier() === 0) return <StaticField />
  // 4. Renderer construction threw, or the token was unreadable.
  if (unavailable) return null
  // 5. The context was lost.
  if (contextLost) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }}
    />
  )
}
