import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { createAdminClient } from '@/lib/supabase/admin'
import { findNearbyEvents } from '@/lib/discovery/find-nearby-events'
import { buildDigestEmailHtml } from '@/lib/email/digest'
import type { UserPreferences } from '@/lib/types'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Runs weekly (see vercel.json). For each subscriber with a location and the
// digest enabled, find the next week of nearby events and email them one note.
export async function GET(request: Request) {
  if (request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const resendKey = process.env.RESEND_API_KEY
  if (!resendKey) {
    return NextResponse.json({ error: 'RESEND_API_KEY not set' }, { status: 500 })
  }
  const resend = new Resend(resendKey)
  const supabase = createAdminClient()

  // Only email people whose chosen digest day is today (server runs in UTC; the
  // weekday name is close enough for a once-a-week send).
  const today = new Date()
    .toLocaleDateString('en-US', { weekday: 'long', timeZone: 'Asia/Singapore' })
    .toLowerCase()

  const dateFrom = new Date().toISOString()
  const dateTo = new Date(Date.now() + 7 * 86_400_000).toISOString()

  const { data: users } = await supabase
    .from('user_preferences')
    .select('user_id, postal_code, lat, lng, radius_km, categories, digest_day')
    .eq('digest_enabled', true)

  let sent = 0
  let skipped = 0

  for (const user of (users as UserPreferences[]) ?? []) {
    if ((user.digest_day ?? 'friday') !== today) {
      skipped++
      continue
    }
    if (user.lat == null || user.lng == null) {
      skipped++
      continue
    }

    const events = await findNearbyEvents(supabase, {
      lat: user.lat,
      lng: user.lng,
      radiusKm: user.radius_km || 5,
      categories: user.categories ?? [],
      dateFrom,
      dateTo,
      limit: 8,
    })
    if (events.length === 0) {
      skipped++
      continue
    }

    const { data: authData } = await supabase.auth.admin.getUserById(user.user_id)
    const email = authData?.user?.email
    if (!email) {
      skipped++
      continue
    }

    try {
      await resend.emails.send({
        from: 'EventDrop <digest@eventdrop.sg>',
        to: email,
        subject: `${events.length} things happening near you this week`,
        html: buildDigestEmailHtml(events),
      })
      sent++
    } catch {
      skipped++
    }
  }

  return NextResponse.json({ ok: true, sent, skipped })
}
