'use client'

import { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { Map as MapIcon, List, Search, X, SlidersHorizontal } from 'lucide-react'
import type { EventWithDistance } from '@/lib/types'
import { CATEGORIES } from '@/lib/categories'
import EventCard from '@/components/events/EventCard'
import { dayGroupLabel } from '@/lib/format'

// Mapbox touches the DOM/window, so it must stay client-only.
const EventMap = dynamic(() => import('@/components/events/EventMap'), {
  ssr: false,
  loading: () => (
    <div className="h-full min-h-[400px] rounded-2xl bg-surface border border-border animate-pulse" />
  ),
})

interface Props {
  initialEvents: EventWithDistance[]
  savedIds: string[]
  signedIn: boolean
  center: { lat: number; lng: number } | null
  hasLocation: boolean
}

export default function DiscoverView({
  initialEvents,
  savedIds,
  signedIn,
  center,
  hasLocation,
}: Props) {
  const [view, setView] = useState<'list' | 'map'>('list')
  const [events, setEvents] = useState<EventWithDistance[]>(initialEvents)
  const [selected, setSelected] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const savedSet = useMemo(() => new Set(savedIds), [savedIds])

  // Refetch whenever the category filter or search term changes. We debounce the
  // search so we are not firing a request on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 350)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      const params = new URLSearchParams()
      if (selected.length) params.set('categories', selected.join(','))
      if (query) params.set('q', query)
      const res = await fetch(`/api/discover?${params.toString()}`)
      const json = await res.json()
      if (!cancelled) {
        setEvents(json.events || [])
        setLoading(false)
      }
    }
    // Skip the initial render — we already have server-rendered events for that.
    if (selected.length === 0 && query === '') {
      setEvents(initialEvents)
      return
    }
    load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, query])

  function toggleCategory(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    )
  }

  // Group list-view results by day for a calendar-ish feel.
  const grouped = useMemo(() => {
    const map = new Map<string, EventWithDistance[]>()
    for (const e of events) {
      const key = dayGroupLabel(e.start_datetime)
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(e)
    }
    return Array.from(map.entries())
  }, [events])

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-bold">Discover</h1>
          <p className="text-muted text-sm">
            {hasLocation
              ? 'Sorted by what is closest to you.'
              : 'Set your postcode in Settings to sort by distance.'}
          </p>
        </div>
        <div className="flex items-center bg-surface border border-border rounded-xl p-1">
          <button
            onClick={() => setView('list')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              view === 'list' ? 'bg-primary text-white' : 'text-muted'
            }`}
          >
            <List size={16} /> List
          </button>
          <button
            onClick={() => setView('map')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              view === 'map' ? 'bg-primary text-white' : 'text-muted'
            }`}
          >
            <MapIcon size={16} /> Map
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-3">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search events, venues, what you feel like doing..."
          className="w-full bg-surface border border-border rounded-xl pl-9 pr-9 py-2.5 text-sm focus:border-primary outline-none"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-text"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Category filter chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-2">
        <SlidersHorizontal size={16} className="text-muted shrink-0" />
        {CATEGORIES.map((c) => {
          const on = selected.includes(c.id)
          return (
            <button
              key={c.id}
              onClick={() => toggleCategory(c.id)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium border transition ${
                on
                  ? 'text-white border-transparent'
                  : 'bg-surface text-muted border-border hover:border-primary'
              }`}
              style={on ? { backgroundColor: c.hex } : undefined}
            >
              {c.emoji} {c.label}
            </button>
          )
        })}
      </div>

      {loading && <p className="text-muted text-sm mb-3">Finding events...</p>}

      {!loading && events.length === 0 && (
        <div className="text-center py-20">
          <p className="text-lg font-semibold mb-1">Nothing matches yet</p>
          <p className="text-muted text-sm">
            Try clearing a filter or widening your search.
          </p>
        </div>
      )}

      {view === 'map' ? (
        <div className="h-[calc(100vh-320px)] min-h-[420px]">
          <EventMap events={events} center={center} />
        </div>
      ) : (
        <div className="space-y-8">
          {grouped.map(([label, group]) => (
            <section key={label}>
              <h2 className="text-sm font-bold text-muted uppercase tracking-wide mb-3">
                {label}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.map((e) => (
                  <EventCard
                    key={e.id}
                    event={e}
                    signedIn={signedIn}
                    saved={savedSet.has(e.id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
