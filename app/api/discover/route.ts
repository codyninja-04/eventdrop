import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { findNearbyEvents, searchEvents } from '@/lib/discovery/find-nearby-events'
import type { EventRecord, UserPreferences } from '@/lib/types'

export const dynamic = 'force-dynamic'

const HORIZON_DAYS = 60

// Powers the live filtering on /discover. Works for logged-out users too — it
// just falls back to an island-wide upcoming list with no distance sorting.
export async function GET(request: Request) {
  const supabase = createClient()
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim() || ''
  const categories =
    searchParams.get('categories')?.split(',').filter(Boolean) ?? []

  // A text search short-circuits the location logic — people searching by name
  // want the match, wherever it is.
  if (q) {
    let results = await searchEvents(supabase, q, 40)
    if (categories.length) {
      results = results.filter((e) => categories.includes(e.category))
    }
    return NextResponse.json({ events: results })
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  let prefs: UserPreferences | null = null
  if (user) {
    const { data } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', user.id)
      .single()
    prefs = (data as UserPreferences) ?? null
  }

  const now = new Date().toISOString()
  const to = new Date(Date.now() + HORIZON_DAYS * 86_400_000).toISOString()

  if (prefs?.lat != null && prefs?.lng != null) {
    const events = await findNearbyEvents(supabase, {
      lat: prefs.lat,
      lng: prefs.lng,
      radiusKm: Math.max(prefs.radius_km ?? 5, 25),
      categories,
      dateFrom: now,
      dateTo: to,
      limit: 80,
    })
    return NextResponse.json({ events })
  }

  // No location: plain upcoming list, optionally filtered by category.
  let query = supabase
    .from('events')
    .select('*')
    .eq('status', 'published')
    .gte('start_datetime', now)
    .lte('start_datetime', to)
    .order('start_datetime', { ascending: true })
    .limit(80)
  if (categories.length) query = query.in('category', categories)

  const { data } = await query
  return NextResponse.json({ events: (data as EventRecord[]) ?? [] })
}
