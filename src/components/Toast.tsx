import { Check } from 'lucide-react'

export function ToastBanner({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div
      role="status"
      aria-live="polite"
      className="vakeel-toast"
    >
      <Check size={13} color="#D7F36A" />
      <span>{message}</span>
    </div>
  )
}
