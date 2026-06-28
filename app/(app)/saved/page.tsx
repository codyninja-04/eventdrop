import Link from 'next/link'
import { Bookmark } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import type { EventRecord } from '@/lib/types'
import { isPast } from '@/lib/format'
import EventCard from '@/components/events/EventCard'

export const dynamic = 'force-dynamic'

export default async function SavedPage() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null // middleware redirects, this is just a guard

  // Pull the saved rows, then the events themselves. Two queries keeps the join
  // simple and lets us drop events that were deleted by their organizer.
  const { data: saves } = await supabase
    .from('saved_events')
    .select('event_id, saved_at')
    .eq('user_id', user.id)
    .order('saved_at', { ascending: false })

  const ids = (saves ?? []).map((s) => s.event_id)
  let events: EventRecord[] = []
  if (ids.length) {
    const { data } = await supabase
      .from('events')
      .select('*')
      .in('id', ids)
      .eq('status', 'published')
    events = (data as EventRecord[]) ?? []
  }

  // Preserve saved-at order, then split upcoming vs past.
  const order = new Map(ids.map((id, i) => [id, i]))
  events.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
  const upcoming = events.filter((e) => !isPast(e.start_datetime))
  const past = events.filter((e) => isPast(e.start_datetime))

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-6">
      <h1 className="text-2xl font-bold mb-1">Saved</h1>
      <p className="text-muted text-sm mb-6">
        The events you bookmarked. We will remind you the day before.
      </p>

      {events.length === 0 && (
        <div className="text-center py-20">
          <Bookmark size={28} className="mx-auto text-muted mb-3" />
          <p className="text-lg font-semibold mb-1">Nothing saved yet</p>
          <p className="text-muted text-sm mb-4">
            Tap the bookmark on any event to keep it here.
          </p>
          <Link
            href="/discover"
            className="inline-block bg-primary text-white px-5 py-2.5 rounded-xl font-semibold hover:opacity-90 transition"
          >
            Find something to do
          </Link>
        </div>
      )}

      {upcoming.length > 0 && (
        <section className="mb-10">
          <h2 className="text-sm font-bold text-muted uppercase tracking-wide mb-3">
            Upcoming
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((e) => (
              <EventCard key={e.id} event={e} signedIn saved />
            ))}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section className="opacity-70">
          <h2 className="text-sm font-bold text-muted uppercase tracking-wide mb-3">
            Already happened
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((e) => (
              <EventCard key={e.id} event={e} signedIn saved />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
