// Shared domain types for EventDrop

export type Category =
  | 'arts_culture'
  | 'food_drink'
  | 'fitness'
  | 'community'
  | 'education'
  | 'music'
  | 'outdoor'
  | 'family'
  | 'tech'
  | 'markets'
  | 'heritage'

export type EventStatus = 'draft' | 'published' | 'cancelled' | 'past'

export type DigestDay =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday'

export interface EventRecord {
  id: string
  organizer_id: string | null
  created_at: string
  updated_at: string
  title: string
  description: string
  category: Category
  tags: string[]
  start_datetime: string
  end_datetime: string | null
  is_recurring: boolean
  recurrence_rule: string | null
  venue_name: string
  address: string
  lat: number
  lng: number
  postal_code: string | null
  district: string | null
  is_free: boolean
  price_min: number
  price_max: number | null
  ticket_url: string | null
  cover_image_url: string | null
  status: EventStatus
  views: number
  saves: number
}

// What the discovery + map UI actually needs. Distance is computed client/server
// side, so it is optional on the base record.
export interface EventWithDistance extends EventRecord {
  distance_km?: number
}

export interface UserPreferences {
  user_id: string
  updated_at: string
  postal_code: string | null
  lat: number | null
  lng: number | null
  radius_km: number
  categories: Category[]
  digest_enabled: boolean
  digest_day: DigestDay
  push_enabled: boolean
  push_subscription: PushSubscriptionJSON | null
}

export interface SavedEvent {
  user_id: string
  event_id: string
  saved_at: string
}

// Shape the organizer submission form posts to the API.
export interface EventDraft {
  title: string
  description: string
  category: Category
  tags: string[]
  start_datetime: string
  end_datetime: string | null
  venue_name: string
  address: string
  lat: number
  lng: number
  postal_code: string | null
  district: string | null
  is_free: boolean
  price_min: number
  price_max: number | null
  ticket_url: string | null
  cover_image_url: string | null
  status: EventStatus
}
