import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, MapPin, Clock, Ticket, ExternalLink, Tag } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { EventRecord } from '@/lib/types'
import { formatEventWhen, formatPrice } from '@/lib/format'
import CategoryChip from '@/components/events/CategoryChip'
import SaveButton from '@/components/events/SaveButton'
import EventMap from '@/components/events/EventMap'

export const dynamic = 'force-dynamic'

export default async function EventDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('id', params.id)
    .eq('status', 'published')
    .single()

  if (!event) notFound()
  const ev = event as EventRecord

  // Bump the view counter without blocking render. Uses the service role so the
  // SELECT-only RLS policy on events does not stop the update.
  try {
    await createAdminClient().rpc('increment_views', { event_id: ev.id })
  } catch {
    // View counting is best-effort; never fail the page over it.
  }

  let saved = false
  if (user) {
    const { data } = await supabase
      .from('saved_events')
      .select('event_id')
      .eq('user_id', user.id)
      .eq('event_id', ev.id)
      .maybeSingle()
    saved = !!data
  }

  const price = formatPrice(ev.is_free, ev.price_min, ev.price_max)

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-6">
      <Link
        href="/discover"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-text mb-4"
      >
        <ArrowLeft size={16} /> Back to discover
      </Link>

      <div className="relative rounded-2xl overflow-hidden border border-border bg-surface mb-5">
        {ev.cover_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ev.cover_image_url}
            alt=""
            className="w-full h-56 md:h-72 object-cover"
          />
        ) : (
          <div className="w-full h-40 flex items-center justify-center text-muted">
            <MapPin size={32} />
          </div>
        )}
        <div className="absolute top-4 left-4 flex gap-2">
          <CategoryChip category={ev.category} />
          <span
            className={`text-[11px] font-bold px-2.5 py-1 rounded-full text-white self-start ${
              ev.is_free ? 'bg-free' : 'bg-paid'
            }`}
          >
            {price}
          </span>
        </div>
      </div>

      <div className="flex items-start justify-between gap-4 mb-4">
        <h1 className="text-2xl md:text-3xl font-bold leading-tight">{ev.title}</h1>
        <SaveButton
          eventId={ev.id}
          initialSaved={saved}
          signedIn={!!user}
          variant="full"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-3 mb-6">
        <InfoRow icon={<Clock size={18} className="text-primary" />} label="When">
          {formatEventWhen(ev.start_datetime, ev.end_datetime)}
          {ev.is_recurring && (
            <span className="block text-xs text-muted">Recurring event</span>
          )}
        </InfoRow>
        <InfoRow icon={<MapPin size={18} className="text-primary" />} label="Where">
          <span className="font-medium">{ev.venue_name}</span>
          <span className="block text-sm text-muted">{ev.address}</span>
          {ev.district && (
            <span className="block text-xs text-muted">{ev.district}</span>
          )}
        </InfoRow>
      </div>

      <div className="prose-sm whitespace-pre-line text-text leading-relaxed mb-6">
        {ev.description}
      </div>

      {ev.tags?.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <Tag size={15} className="text-muted" />
          {ev.tags.map((t) => (
            <span
              key={t}
              className="text-xs bg-surface border border-border rounded-full px-2.5 py-1 text-muted"
            >
              {t}
            </span>
          ))}
        </div>
      )}

      {!ev.is_free && ev.ticket_url && (
        <a
          href={ev.ticket_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-primary text-white font-semibold px-5 py-3 rounded-xl hover:opacity-90 transition mb-8"
        >
          <Ticket size={18} /> Get tickets <ExternalLink size={15} />
        </a>
      )}

      <h2 className="text-sm font-bold text-muted uppercase tracking-wide mb-3">
        On the map
      </h2>
      <div className="h-72">
        <EventMap
          events={[ev]}
          center={{ lat: ev.lat, lng: ev.lng }}
        />
      </div>

      <p className="text-xs text-muted mt-4">
        {ev.views} views · {ev.saves} saves
      </p>
    </div>
  )
}

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="bg-surface border border-border rounded-xl p-4 flex gap-3">
      <div className="mt-0.5">{icon}</div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-muted uppercase tracking-wide mb-0.5">
          {label}
        </div>
        <div className="text-sm">{children}</div>
      </div>
    </div>
  )
}
