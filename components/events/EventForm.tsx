'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MapPin, Image as ImageIcon, Eye, Loader2, Check } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { CATEGORIES } from '@/lib/categories'
import { districtFromPostal } from '@/lib/districts'
import type { Category, EventDraft, EventRecord } from '@/lib/types'
import CategoryChip from './CategoryChip'
import { formatEventWhen, formatPrice } from '@/lib/format'

interface GeoOption {
  address: string
  lat: number
  lng: number
  postal_code: string | null
}

// One form, two modes: create (no existing prop) and edit (existing event).
export default function EventForm({ existing }: { existing?: EventRecord }) {
  const router = useRouter()
  const supabase = createClient()

  const [title, setTitle] = useState(existing?.title ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [category, setCategory] = useState<Category>(existing?.category ?? 'community')
  const [tags, setTags] = useState((existing?.tags ?? []).join(', '))
  const [start, setStart] = useState(toLocalInput(existing?.start_datetime))
  const [end, setEnd] = useState(toLocalInput(existing?.end_datetime))
  const [venue, setVenue] = useState(existing?.venue_name ?? '')
  const [address, setAddress] = useState(existing?.address ?? '')
  const [postal, setPostal] = useState(existing?.postal_code ?? '')
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    existing ? { lat: existing.lat, lng: existing.lng } : null
  )
  const [isFree, setIsFree] = useState(existing?.is_free ?? true)
  const [priceMin, setPriceMin] = useState(String(existing?.price_min ?? 0))
  const [priceMax, setPriceMax] = useState(
    existing?.price_max != null ? String(existing.price_max) : ''
  )
  const [ticketUrl, setTicketUrl] = useState(existing?.ticket_url ?? '')
  const [coverUrl, setCoverUrl] = useState(existing?.cover_image_url ?? '')

  const [geoOptions, setGeoOptions] = useState<GeoOption[]>([])
  const [geoLoading, setGeoLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function searchAddress() {
    if (!address.trim()) return
    setGeoLoading(true)
    const res = await fetch(`/api/geocode?q=${encodeURIComponent(address)}`)
    const json = await res.json()
    setGeoOptions(json.results || [])
    setGeoLoading(false)
  }

  function pickAddress(o: GeoOption) {
    setAddress(o.address)
    setCoords({ lat: o.lat, lng: o.lng })
    if (o.postal_code) setPostal(o.postal_code)
    setGeoOptions([])
  }

  async function handleImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError(null)
    const ext = file.name.split('.').pop()
    const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
    const { error: upErr } = await supabase.storage
      .from('event-images')
      .upload(path, file, { cacheControl: '3600', upsert: false })
    if (upErr) {
      setError(`Image upload failed: ${upErr.message}`)
      setUploading(false)
      return
    }
    const { data } = supabase.storage.from('event-images').getPublicUrl(path)
    setCoverUrl(data.publicUrl)
    setUploading(false)
  }

  function buildDraft(status: 'draft' | 'published'): EventDraft | null {
    if (!title.trim() || !description.trim() || !venue.trim() || !start) {
      setError('Title, description, venue and start time are required.')
      return null
    }
    if (!coords) {
      setError('Search the address and pick a location so we can map it.')
      return null
    }
    return {
      title: title.trim(),
      description: description.trim(),
      category,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      start_datetime: new Date(start).toISOString(),
      end_datetime: end ? new Date(end).toISOString() : null,
      venue_name: venue.trim(),
      address: address.trim(),
      lat: coords.lat,
      lng: coords.lng,
      postal_code: postal.trim() || null,
      district: districtFromPostal(postal),
      is_free: isFree,
      price_min: isFree ? 0 : Number(priceMin) || 0,
      price_max: isFree || !priceMax ? null : Number(priceMax),
      ticket_url: isFree ? null : ticketUrl.trim() || null,
      cover_image_url: coverUrl || null,
      status,
    }
  }

  async function submit(status: 'draft' | 'published') {
    setError(null)
    const draft = buildDraft(status)
    if (!draft) return
    setSaving(true)
    const res = await fetch(
      existing ? `/api/events/${existing.id}` : '/api/events',
      {
        method: existing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      }
    )
    if (!res.ok) {
      const j = await res.json().catch(() => ({}))
      setError(j.error || 'Something went wrong saving the event.')
      setSaving(false)
      return
    }
    router.push('/organize')
    router.refresh()
  }

  // Preview card mirrors what the discover list will show.
  if (preview) {
    const draft = buildDraft('published')
    return (
      <div className="max-w-lg mx-auto">
        <div className="bg-surface border border-border rounded-2xl overflow-hidden mb-4">
          {coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coverUrl} alt="" className="w-full h-44 object-cover" />
          )}
          <div className="p-4">
            <CategoryChip category={category} size="sm" />
            <h3 className="font-bold text-lg mt-2">{title || 'Untitled event'}</h3>
            <p className="text-sm text-muted mt-1">
              {start ? formatEventWhen(new Date(start).toISOString(), end ? new Date(end).toISOString() : null) : 'No date set'}
            </p>
            <p className="text-sm text-muted flex items-center gap-1 mt-0.5">
              <MapPin size={13} /> {venue || 'No venue'}
            </p>
            <span
              className={`inline-block mt-2 text-[11px] font-bold px-2 py-1 rounded-full text-white ${
                isFree ? 'bg-free' : 'bg-paid'
              }`}
            >
              {formatPrice(isFree, Number(priceMin) || 0, priceMax ? Number(priceMax) : null)}
            </span>
            <p className="text-sm mt-3 whitespace-pre-line line-clamp-3">
              {description}
            </p>
          </div>
        </div>
        {error && <p className="text-red-600 text-sm mb-3">{error}</p>}
        <div className="flex gap-3">
          <button
            onClick={() => setPreview(false)}
            className="flex-1 border border-border rounded-xl py-2.5 font-semibold hover:border-primary transition"
          >
            Keep editing
          </button>
          <button
            onClick={() => submit('published')}
            disabled={saving || !draft}
            className="flex-1 bg-primary text-white rounded-xl py-2.5 font-semibold hover:opacity-90 transition disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            Publish
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto space-y-5">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg p-3">
          {error}
        </div>
      )}

      <Field label="Title">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Sunset yoga at Marina Barrage"
          className="input"
        />
      </Field>

      <Field label="Description">
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          placeholder="What is it, who is it for, what should people bring?"
          className="input resize-none"
        />
      </Field>

      <Field label="Category">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium border transition ${
                category === c.id
                  ? 'text-white border-transparent'
                  : 'bg-surface text-muted border-border hover:border-primary'
              }`}
              style={category === c.id ? { backgroundColor: c.hex } : undefined}
            >
              {c.emoji} {c.label}
            </button>
          ))}
        </div>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Starts">
          <input
            type="datetime-local"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Ends (optional)">
          <input
            type="datetime-local"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className="input"
          />
        </Field>
      </div>

      <Field label="Venue name">
        <input
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
          placeholder="Marina Barrage Green Roof"
          className="input"
        />
      </Field>

      <Field label="Address">
        <div className="flex gap-2">
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                searchAddress()
              }
            }}
            placeholder="Type an address or place, then search"
            className="input"
          />
          <button
            type="button"
            onClick={searchAddress}
            className="shrink-0 border border-border rounded-lg px-3 hover:border-primary transition"
          >
            {geoLoading ? <Loader2 size={16} className="animate-spin" /> : 'Search'}
          </button>
        </div>
        {geoOptions.length > 0 && (
          <ul className="mt-2 border border-border rounded-lg overflow-hidden divide-y divide-border bg-surface">
            {geoOptions.map((o, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => pickAddress(o)}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-bg flex items-center gap-2"
                >
                  <MapPin size={14} className="text-primary shrink-0" />
                  {o.address}
                </button>
              </li>
            ))}
          </ul>
        )}
        {coords && (
          <p className="text-xs text-free mt-1.5 flex items-center gap-1">
            <Check size={12} /> Location pinned{postal ? ` · ${postal}` : ''}
          </p>
        )}
      </Field>

      <Field label="Admission">
        <div className="flex gap-2 mb-3">
          <Toggle on={isFree} onClick={() => setIsFree(true)} label="Free" />
          <Toggle on={!isFree} onClick={() => setIsFree(false)} label="Paid" />
        </div>
        {!isFree && (
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min={0}
              value={priceMin}
              onChange={(e) => setPriceMin(e.target.value)}
              placeholder="Price from ($)"
              className="input"
            />
            <input
              type="number"
              min={0}
              value={priceMax}
              onChange={(e) => setPriceMax(e.target.value)}
              placeholder="Price to ($, optional)"
              className="input"
            />
            <input
              value={ticketUrl}
              onChange={(e) => setTicketUrl(e.target.value)}
              placeholder="Ticket link (https://...)"
              className="input col-span-2"
            />
          </div>
        )}
      </Field>

      <Field label="Tags (comma separated)">
        <input
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="yoga, sunset, wellness"
          className="input"
        />
      </Field>

      <Field label="Cover image">
        <label className="flex items-center gap-3 border border-dashed border-border rounded-xl px-4 py-4 cursor-pointer hover:border-primary transition">
          {uploading ? (
            <Loader2 size={18} className="animate-spin text-primary" />
          ) : (
            <ImageIcon size={18} className="text-muted" />
          )}
          <span className="text-sm text-muted">
            {coverUrl ? 'Replace image' : 'Upload a cover image'}
          </span>
          <input type="file" accept="image/*" onChange={handleImage} className="hidden" />
        </label>
        {coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt=""
            className="mt-2 w-full h-40 object-cover rounded-xl border border-border"
          />
        )}
      </Field>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={() => submit('draft')}
          disabled={saving}
          className="border border-border rounded-xl px-4 py-2.5 font-semibold hover:border-primary transition disabled:opacity-50"
        >
          Save draft
        </button>
        <button
          type="button"
          onClick={() => {
            setError(null)
            if (buildDraft('published')) setPreview(true)
          }}
          className="flex-1 bg-primary text-white rounded-xl py-2.5 font-semibold hover:opacity-90 transition inline-flex items-center justify-center gap-2"
        >
          <Eye size={16} /> Preview & publish
        </button>
      </div>

      <style jsx>{`
        :global(.input) {
          width: 100%;
          background: #ffffff;
          border: 1px solid #e7e5e4;
          border-radius: 0.5rem;
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
          outline: none;
        }
        :global(.input:focus) {
          border-color: #ea580c;
        }
      `}</style>
    </div>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1.5">{label}</label>
      {children}
    </div>
  )
}

function Toggle({
  on,
  onClick,
  label,
}: {
  on: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 rounded-lg py-2 text-sm font-semibold border transition ${
        on
          ? 'bg-primary text-white border-transparent'
          : 'bg-surface text-muted border-border hover:border-primary'
      }`}
    >
      {label}
    </button>
  )
}

// Converts a stored ISO string to the value a datetime-local input expects,
// in the browser's local time.
function toLocalInput(iso?: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16)
}
