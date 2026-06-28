import { createClient } from '@/lib/supabase/server'
import { findNearbyEvents } from '@/lib/discovery/find-nearby-events'
import { distanceKm } from '@/lib/distance'
import type { EventRecord, EventWithDistance, UserPreferences } from '@/lib/types'
import DiscoverView from '@/components/discover/DiscoverView'

export const dynamic = 'force-dynamic'

// Pull a generous window of upcoming events so the list and map have something
// to show even before the user narrows things down with filters.
const HORIZON_DAYS = 60

export default async function DiscoverPage() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let prefs: UserPreferences | null = null
  let savedIds: string[] = []
  if (user) {
    const [{ data: p }, { data: saves }] = await Promise.all([
      supabase.from('user_preferences').select('*').eq('user_id', user.id).single(),
      supabase.from('saved_events').select('event_id').eq('user_id', user.id),
    ])
    prefs = (p as UserPreferences) ?? null
    savedIds = (saves ?? []).map((s) => s.event_id)
  }

  const now = new Date().toISOString()
  const to = new Date(Date.now() + HORIZON_DAYS * 86_400_000).toISOString()
  const center =
    prefs?.lat != null && prefs?.lng != null
      ? { lat: prefs.lat, lng: prefs.lng }
      : null

  let events: EventWithDistance[]
  if (center) {
    // Wide radius for the first load — filters tighten it later if needed.
    events = await findNearbyEvents(supabase, {
      lat: center.lat,
      lng: center.lng,
      radiusKm: Math.max(prefs?.radius_km ?? 5, 25),
      categories: prefs?.categories ?? [],
      dateFrom: now,
      dateTo: to,
      limit: 60,
    })
  } else {
    const { data } = await supabase
      .from('events')
      .select('*')
      .eq('status', 'published')
      .gte('start_datetime', now)
      .lte('start_datetime', to)
      .order('start_datetime', { ascending: true })
      .limit(60)
    events = (data as EventRecord[]) ?? []
  }

  return (
    <DiscoverView
      initialEvents={events}
      savedIds={savedIds}
      signedIn={!!user}
      center={center}
      hasLocation={!!center}
    />
  )
}
