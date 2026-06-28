import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { EventDraft } from '@/lib/types'
import { districtFromPostal } from '@/lib/districts'

// POST: create a new event owned by the signed-in organizer.
export async function POST(request: Request) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json().catch(() => null)) as EventDraft | null
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 })

  const validation = validateDraft(body)
  if (validation) return NextResponse.json({ error: validation }, { status: 400 })

  const { data, error } = await supabase
    .from('events')
    .insert({
      organizer_id: user.id,
      title: body.title,
      description: body.description,
      category: body.category,
      tags: body.tags ?? [],
      start_datetime: body.start_datetime,
      end_datetime: body.end_datetime,
      venue_name: body.venue_name,
      address: body.address,
      lat: body.lat,
      lng: body.lng,
      postal_code: body.postal_code,
      district: body.district ?? districtFromPostal(body.postal_code),
      is_free: body.is_free,
      price_min: body.is_free ? 0 : body.price_min ?? 0,
      price_max: body.is_free ? null : body.price_max,
      ticket_url: body.is_free ? null : body.ticket_url,
      cover_image_url: body.cover_image_url,
      status: body.status === 'draft' ? 'draft' : 'published',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ event: data }, { status: 201 })
}

function validateDraft(d: EventDraft): string | null {
  if (!d.title?.trim()) return 'Title is required.'
  if (!d.description?.trim()) return 'Description is required.'
  if (!d.venue_name?.trim()) return 'Venue is required.'
  if (!d.start_datetime) return 'Start time is required.'
  if (typeof d.lat !== 'number' || typeof d.lng !== 'number')
    return 'A mapped location is required.'
  return null
}
