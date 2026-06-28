'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bookmark } from 'lucide-react'

// Toggles a saved event. Optimistic: flips immediately, rolls back on error,
// and bounces a logged-out user to login rather than failing silently.
export default function SaveButton({
  eventId,
  initialSaved,
  signedIn,
  variant = 'icon',
}: {
  eventId: string
  initialSaved: boolean
  signedIn: boolean
  variant?: 'icon' | 'full'
}) {
  const router = useRouter()
  const [saved, setSaved] = useState(initialSaved)
  const [busy, setBusy] = useState(false)

  async function toggle(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!signedIn) {
      router.push('/login?next=/discover')
      return
    }
    if (busy) return
    setBusy(true)
    const next = !saved
    setSaved(next)
    const res = await fetch(`/api/events/${eventId}/save`, {
      method: next ? 'POST' : 'DELETE',
    })
    if (!res.ok) setSaved(!next) // roll back
    setBusy(false)
    router.refresh()
  }

  if (variant === 'full') {
    return (
      <button
        onClick={toggle}
        disabled={busy}
        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition disabled:opacity-60 ${
          saved
            ? 'bg-primary text-white'
            : 'bg-surface border border-border hover:border-primary'
        }`}
      >
        <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
        {saved ? 'Saved' : 'Save'}
      </button>
    )
  }

  return (
    <button
      onClick={toggle}
      disabled={busy}
      aria-label={saved ? 'Remove from saved' : 'Save event'}
      className={`w-9 h-9 flex items-center justify-center rounded-full backdrop-blur transition ${
        saved
          ? 'bg-primary text-white'
          : 'bg-white/90 text-text hover:bg-white border border-border'
      }`}
    >
      <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
