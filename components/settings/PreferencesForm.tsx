'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Check, MapPin, Bell } from 'lucide-react'
import { CATEGORIES } from '@/lib/categories'
import { districtFromPostal } from '@/lib/districts'
import { urlBase64ToUint8Array } from '@/lib/push-client'
import type { Category, DigestDay, UserPreferences } from '@/lib/types'

const DAYS: DigestDay[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
]

export default function PreferencesForm({
  initial,
  email,
}: {
  initial: UserPreferences | null
  email: string
}) {
  const router = useRouter()
  const [postal, setPostal] = useState(initial?.postal_code ?? '')
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initial?.lat != null && initial?.lng != null
      ? { lat: initial.lat, lng: initial.lng }
      : null
  )
  const [radius, setRadius] = useState(initial?.radius_km ?? 5)
  const [categories, setCategories] = useState<Category[]>(initial?.categories ?? [])
  const [digestEnabled, setDigestEnabled] = useState(initial?.digest_enabled ?? true)
  const [digestDay, setDigestDay] = useState<DigestDay>(initial?.digest_day ?? 'friday')
  const [pushEnabled, setPushEnabled] = useState(initial?.push_enabled ?? false)

  const [geoLoading, setGeoLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function locate() {
    if (!postal.trim()) return
    setGeoLoading(true)
    setError(null)
    const res = await fetch(`/api/geocode?q=${encodeURIComponent(postal + ' Singapore')}`)
    const json = await res.json()
    const first = json.results?.[0]
    if (first) {
      setCoords({ lat: first.lat, lng: first.lng })
    } else {
      setError('Could not find that postcode. Double-check the digits?')
    }
    setGeoLoading(false)
  }

  function toggleCategory(id: Category) {
    setCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    )
  }

  async function enablePush(): Promise<PushSubscriptionJSON | null> {
    const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
    if (!vapid || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      setError('Push is not available in this browser.')
      return null
    }
    const reg = await navigator.serviceWorker.register('/sw.js')
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      setError('Notifications were blocked.')
      return null
    }
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapid) as BufferSource,
    })
    return sub.toJSON()
  }

  async function save() {
    setSaving(true)
    setSaved(false)
    setError(null)

    let pushSubscription: PushSubscriptionJSON | null = null
    if (pushEnabled && !initial?.push_subscription) {
      pushSubscription = await enablePush()
      if (!pushSubscription) {
        setPushEnabled(false)
        setSaving(false)
        return
      }
    }

    const res = await fetch('/api/preferences', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        postal_code: postal.trim() || null,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        district: districtFromPostal(postal),
        radius_km: radius,
        categories,
        digest_enabled: digestEnabled,
        digest_day: digestDay,
        push_enabled: pushEnabled,
        ...(pushSubscription ? { push_subscription: pushSubscription } : {}),
      }),
    })

    if (!res.ok) {
      const j = await res.json().catch(() => ({}))
      setError(j.error || 'Could not save your preferences.')
      setSaving(false)
      return
    }
    setSaving(false)
    setSaved(true)
    router.refresh()
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="space-y-8 max-w-lg">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg p-3">
          {error}
        </div>
      )}

      {/* Location */}
      <section>
        <h2 className="font-semibold mb-1">Where you are</h2>
        <p className="text-muted text-sm mb-3">
          We sort everything by distance from here. Just the postcode is enough.
        </p>
        <div className="flex gap-2">
          <input
            value={postal}
            onChange={(e) => {
              setPostal(e.target.value)
              setCoords(null)
            }}
            placeholder="Postal code, e.g. 018953"
            className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm focus:border-primary outline-none"
          />
          <button
            onClick={locate}
            className="shrink-0 border border-border rounded-lg px-3 text-sm hover:border-primary transition"
          >
            {geoLoading ? <Loader2 size={16} className="animate-spin" /> : 'Locate'}
          </button>
        </div>
        {coords && (
          <p className="text-xs text-free mt-1.5 flex items-center gap-1">
            <Check size={12} /> Pinned{' '}
            {districtFromPostal(postal) ? `· ${districtFromPostal(postal)}` : ''}
          </p>
        )}

        <label className="block text-sm font-medium mt-4 mb-1">
          Show me events within{' '}
          <span className="text-primary">{radius} km</span>
        </label>
        <input
          type="range"
          min={1}
          max={20}
          value={radius}
          onChange={(e) => setRadius(Number(e.target.value))}
          className="w-full accent-primary"
        />
      </section>

      {/* Interests */}
      <section>
        <h2 className="font-semibold mb-1 flex items-center gap-2">
          <MapPin size={16} className="text-primary" /> What you are into
        </h2>
        <p className="text-muted text-sm mb-3">
          Pick a few and your digest leans toward them. Leave empty to see everything.
        </p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const on = categories.includes(c.id)
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleCategory(c.id)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium border transition ${
                  on ? 'text-white border-transparent' : 'bg-surface text-muted border-border hover:border-primary'
                }`}
                style={on ? { backgroundColor: c.hex } : undefined}
              >
                {c.emoji} {c.label}
              </button>
            )
          })}
        </div>
      </section>

      {/* Digest */}
      <section>
        <h2 className="font-semibold mb-1">Weekly digest</h2>
        <p className="text-muted text-sm mb-3">
          One email to <span className="text-text">{email}</span> with what is on near you.
        </p>
        <label className="flex items-center justify-between bg-surface border border-border rounded-xl px-4 py-3">
          <span className="text-sm font-medium">Send me the weekly digest</span>
          <input
            type="checkbox"
            checked={digestEnabled}
            onChange={(e) => setDigestEnabled(e.target.checked)}
            className="w-5 h-5 accent-primary"
          />
        </label>
        {digestEnabled && (
          <div className="mt-3">
            <label className="block text-sm text-muted mb-1">Send it on</label>
            <select
              value={digestDay}
              onChange={(e) => setDigestDay(e.target.value as DigestDay)}
              className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm focus:border-primary outline-none capitalize"
            >
              {DAYS.map((d) => (
                <option key={d} value={d} className="capitalize">
                  {d}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {/* Push */}
      <section>
        <h2 className="font-semibold mb-1 flex items-center gap-2">
          <Bell size={16} className="text-primary" /> Day-before reminders
        </h2>
        <p className="text-muted text-sm mb-3">
          A browser notification the day before something you saved.
        </p>
        <label className="flex items-center justify-between bg-surface border border-border rounded-xl px-4 py-3">
          <span className="text-sm font-medium">Enable push reminders</span>
          <input
            type="checkbox"
            checked={pushEnabled}
            onChange={(e) => setPushEnabled(e.target.checked)}
            className="w-5 h-5 accent-primary"
          />
        </label>
      </section>

      <button
        onClick={save}
        disabled={saving}
        className="w-full bg-primary text-white font-semibold py-3 rounded-xl hover:opacity-90 transition disabled:opacity-50 inline-flex items-center justify-center gap-2"
      >
        {saving ? (
          <Loader2 size={18} className="animate-spin" />
        ) : saved ? (
          <Check size={18} />
        ) : null}
        {saved ? 'Saved' : 'Save preferences'}
      </button>
    </div>
  )
}
