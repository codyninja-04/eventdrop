import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// PATCH: upsert the signed-in user's preferences. Used by the settings form.
export async function PATCH(request: Request) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => ({}))

  // Whitelist the columns a user is allowed to set on their own preferences.
  const patch: Record<string, unknown> = {
    user_id: user.id,
    postal_code: body.postal_code ?? null,
    lat: body.lat ?? null,
    lng: body.lng ?? null,
    radius_km: body.radius_km ?? 5,
    categories: body.categories ?? [],
    digest_enabled: body.digest_enabled ?? true,
    digest_day: body.digest_day ?? 'friday',
    push_enabled: body.push_enabled ?? false,
  }
  if (body.push_subscription !== undefined) {
    patch.push_subscription = body.push_subscription
  }

  const { data, error } = await supabase
    .from('user_preferences')
    .upsert(patch, { onConflict: 'user_id' })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ preferences: data })
}
