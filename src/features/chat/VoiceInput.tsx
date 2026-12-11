import { useEffect, useRef } from 'react'
import { Mic } from 'lucide-react'
import './chat.css'

interface VoiceInputProps {
  active: boolean
  disabled?: boolean
  onToggle: () => void
}

type AudioContextConstructor = new () => AudioContext

function getAudioContextConstructor(): AudioContextConstructor | undefined {
  if (typeof window === 'undefined') return undefined
  const w = window as typeof window & {
    webkitAudioContext?: AudioContextConstructor
  }
  return window.AudioContext || w.webkitAudioContext
}

/**
 * Inline mic affordance. The waveform is painted straight to a 2D canvas from
 * an AnalyserNode inside a RAF loop — no React state is touched per frame.
 * All media resources are released when dictation stops or the row unmounts.
 */
export function VoiceInput({ active, disabled, onToggle }: VoiceInputProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef<number | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioRef = useRef<AudioContext | null>(null)

  useEffect(() => {
    if (!active) return

    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    let cancelled = false
    const strokeColor =
      getComputedStyle(canvas).getPropertyValue('--lime').trim() || 'lime'

    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) return
        const AudioCtor = getAudioContextConstructor()
        if (!AudioCtor) return

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        streamRef.current = stream

        const audio = new AudioCtor()
        audioRef.current = audio
        const source = audio.createMediaStreamSource(stream)
        const analyser = audio.createAnalyser()
        analyser.fftSize = 1024
        source.connect(analyser)
        const samples = new Uint8Array(analyser.fftSize)

        const draw = () => {
          if (cancelled) return
          analyser.getByteTimeDomainData(samples)

          const width = canvas.width
          const height = canvas.height
          context.clearRect(0, 0, width, height)
          context.beginPath()

          const step = Math.max(1, Math.floor(samples.length / width))
          for (let x = 0; x < width; x += step) {
            const y = ((samples[x] / 128) * height) / 2
            if (x === 0) context.moveTo(x, y)
            else context.lineTo(x, y)
          }

          context.strokeStyle = strokeColor
          context.lineWidth = 2
          context.stroke()
          frameRef.current = window.requestAnimationFrame(draw)
        }

        frameRef.current = window.requestAnimationFrame(draw)
        void audio.resume().catch(() => {})
      } catch {
        // Permission denied / no device: the dictation hook surfaces the
        // user-facing error. Stay silent so automation never sees a console error.
      }
    }

    void start()

    return () => {
      cancelled = true
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current)
        frameRef.current = null
      }
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      const audio = audioRef.current
      audioRef.current = null
      if (audio) void audio.close().catch(() => {})
    }
  }, [active])

  return (
    <button
      type="button"
      className="voice-input-btn pressable"
      data-active={active ? 'true' : 'false'}
      onClick={onToggle}
      disabled={disabled}
      aria-label={active ? 'Stop inline microphone' : 'Start inline microphone'}
      title={active ? 'Stop inline microphone' : 'Start inline microphone'}
    >
      {active ? (
        <canvas
          ref={canvasRef}
          width={64}
          height={18}
          className="voice-waveform-canvas"
          aria-hidden="true"
        />
      ) : (
        <Mic size={14} color="var(--lime)" />
      )}
    </button>
  )
}
