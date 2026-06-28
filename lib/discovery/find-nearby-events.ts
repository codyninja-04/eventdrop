import type { SupabaseClient } from '@supabase/supabase-js'
import type { EventRecord, EventWithDistance } from '@/lib/types'
import { distanceKm } from '@/lib/distance'

// Supabase/PostgREST has no ST_Distance over the wire here, so we narrow with a
// bounding box first (fast, index-friendly) and then sort the survivors by true
// haversine distance. 1° lat ≈ 111km; 1° lng ≈ 111·cos(1.35°) ≈ 110.7km near
// the equator, but Singapore sits at ~1.35°N so we use the well-known ~85km
// figure that keeps the box generous rather than clipping edge events.
const KM_PER_DEG_LAT = 111
const KM_PER_DEG_LNG = 85

export interface FindNearbyParams {
  lat: number
  lng: number
  radiusKm: number
  categories?: string[]
  dateFrom: string
  dateTo: string
  limit?: number
}

export async function findNearbyEvents(
  supabase: SupabaseClient,
  params: FindNearbyParams
): Promise<EventWithDistance[]> {
  const latDelta = params.radiusKm / KM_PER_DEG_LAT
  const lngDelta = params.radiusKm / KM_PER_DEG_LNG

  let query = supabase
    .from('events')
    .select('*')
    .eq('status', 'published')
    .gte('start_datetime', params.dateFrom)
    .lte('start_datetime', params.dateTo)
    .gte('lat', params.lat - latDelta)
    .lte('lat', params.lat + latDelta)
    .gte('lng', params.lng - lngDelta)
    .lte('lng', params.lng + lngDelta)
    .order('start_datetime', { ascending: true })
    .limit((params.limit || 50) * 2)

  if (params.categories && params.categories.length > 0) {
    query = query.in('category', params.categories)
  }

  const { data, error } = await query
  if (error || !data) return []

  // Filter the bounding-box corners that fall outside the true radius, attach a
  // real distance, then sort by date first and distance as the tie-breaker.
  const withDistance = (data as EventRecord[])
    .map((e) => ({
      ...e,
      distance_km: distanceKm(params.lat, params.lng, e.lat, e.lng),
    }))
    .filter((e) => e.distance_km <= params.radiusKm)
    .sort((a, b) => {
      const dt = a.start_datetime.localeCompare(b.start_datetime)
      if (dt !== 0) return dt
      return a.distance_km - b.distance_km
    })

  return withDistance.slice(0, params.limit || 50)
}

export async function searchEvents(
  supabase: SupabaseClient,
  rawQuery: string,
  limit = 20
): Promise<EventRecord[]> {
  const q = rawQuery.trim()
  if (!q) return []

  // websearch_to_tsquery handles partial words and phrases more forgivingly
  // than the default plain config, which matters for short event titles.
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('status', 'published')
    .textSearch('search_vector', q, { type: 'websearch', config: 'english' })
    .gte('start_datetime', new Date().toISOString())
    .order('start_datetime', { ascending: true })
    .limit(limit)

  if (error || !data) return []
  return data as EventRecord[]
}
