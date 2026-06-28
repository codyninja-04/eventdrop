import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { EventDraft } from '@/lib/types'
import { districtFromPostal } from '@/lib/districts'

// PATCH: update an event. RLS ("own_events") guarantees only the organizer can
// touch their own rows, so we do not re-check ownership manually.
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json().catch(() => null)) as Partial<EventDraft> | null
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 })

  const patch: Record<string, unknown> = {
    title: body.title,
    description: body.description,
    category: body.category,
    tags: body.tags,
    start_datetime: body.start_datetime,
    end_datetime: body.end_datetime,
    venue_name: body.venue_name,
    address: body.address,
    lat: body.lat,
    lng: body.lng,
    postal_code: body.postal_code,
    district: body.district ?? districtFromPostal(body.postal_code ?? null),
    is_free: body.is_free,
    price_min: body.is_free ? 0 : body.price_min,
    price_max: body.is_free ? null : body.price_max,
    ticket_url: body.is_free ? null : body.ticket_url,
    cover_image_url: body.cover_image_url,
    status: body.status,
  }
  // Drop undefined keys so we only update what was sent.
  Object.keys(patch).forEach((k) => patch[k] === undefined && delete patch[k])

  const { data, error } = await supabase
    .from('events')
    .update(patch)
    .eq('id', params.id)
    .eq('organizer_id', user.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ event: data })
}

// DELETE: remove an event the organizer owns.
export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { error } = await supabase
    .from('events')
    .delete()
    .eq('id', params.id)
    .eq('organizer_id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
