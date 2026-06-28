import Link from 'next/link'
import { MapPin } from 'lucide-react'
import type { EventWithDistance } from '@/lib/types'
import { formatEventWhen, formatPrice } from '@/lib/format'
import { formatDistance } from '@/lib/distance'
import CategoryChip from './CategoryChip'
import SaveButton from './SaveButton'

// The core list-view card: cover photo, title, when/where, free/paid badge and
// distance. The whole thing is a link to the detail page; the save button sits
// on top and stops propagation so it does not navigate.
export default function EventCard({
  event,
  signedIn,
  saved,
}: {
  event: EventWithDistance
  signedIn: boolean
  saved: boolean
}) {
  const price = formatPrice(event.is_free, event.price_min, event.price_max)

  return (
    <Link
      href={`/events/${event.id}`}
      className="group block bg-surface border border-border rounded-2xl overflow-hidden hover:border-primary/60 hover:shadow-sm transition animate-fade-up"
    >
      <div className="relative h-40 bg-bg">
        {event.cover_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.cover_image_url}
            alt=""
            className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted">
            <MapPin size={28} />
          </div>
        )}
        <div className="absolute top-3 left-3">
          <CategoryChip category={event.category} size="sm" />
        </div>
        <div className="absolute top-3 right-3">
          <SaveButton eventId={event.id} initialSaved={saved} signedIn={signedIn} />
        </div>
        <div className="absolute bottom-3 left-3">
          <span
            className={`text-[11px] font-bold px-2 py-1 rounded-full text-white ${
              event.is_free ? 'bg-free' : 'bg-paid'
            }`}
          >
            {price}
          </span>
        </div>
      </div>

      <div className="p-4">
        <h3 className="font-semibold leading-snug line-clamp-2 mb-1.5">
          {event.title}
        </h3>
        <p className="text-sm text-muted">
          {formatEventWhen(event.start_datetime, event.end_datetime)}
        </p>
        <div className="flex items-center gap-1 text-sm text-muted mt-0.5">
          <MapPin size={13} className="shrink-0" />
          <span className="truncate">{event.venue_name}</span>
        </div>
        {typeof event.distance_km === 'number' && (
          <p className="text-xs text-primary font-medium mt-2">
            {formatDistance(event.distance_km)}
          </p>
        )}
      </div>
    </Link>
  )
}
