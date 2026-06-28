import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getWebPush } from '@/lib/push'
import { formatEventTime } from '@/lib/format'
import type { EventRecord } from '@/lib/types'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Runs daily. Sends a web-push reminder for any saved event starting tomorrow
// to users who turned push reminders on.
export async function GET(request: Request) {
  if (request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const supabase = createAdminClient()
  const webpush = getWebPush()

  // Tomorrow's window in Singapore time.
  const start = new Date(Date.now() + 24 * 3_600_000)
  const end = new Date(Date.now() + 48 * 3_600_000)

  const { data: rows } = await supabase
    .from('saved_events')
    .select('user_id, events!inner(id, title, start_datetime, venue_name, status)')
    .gte('events.start_datetime', start.toISOString())
    .lt('events.start_datetime', end.toISOString())
    .eq('events.status', 'published')

  let sent = 0
  for (const row of (rows as any[]) ?? []) {
    const ev = row.events as EventRecord
    const { data: pref } = await supabase
      .from('user_preferences')
      .select('push_enabled, push_subscription')
      .eq('user_id', row.user_id)
      .single()

    if (!pref?.push_enabled || !pref.push_subscription) continue

    try {
      await webpush.sendNotification(
        pref.push_subscription as any,
        JSON.stringify({
          title: `Tomorrow: ${ev.title}`,
          body: `${formatEventTime(ev.start_datetime)} at ${ev.venue_name}`,
          url: `/events/${ev.id}`,
        })
      )
      sent++
    } catch {
      // Subscription likely expired; ignore and move on.
    }
  }

  return NextResponse.json({ ok: true, sent })
}
