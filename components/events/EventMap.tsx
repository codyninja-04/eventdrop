'use client'

import { useEffect, useRef } from 'react'
import mapboxgl from 'mapbox-gl'
import type { EventWithDistance } from '@/lib/types'
import { categoryMeta } from '@/lib/categories'
import { formatEventWhen, formatPrice } from '@/lib/format'

// Singapore, roughly centred on the city. Used as the fallback view when the
// user has not set a postcode yet.
const SG_CENTER: [number, number] = [103.8198, 1.3521]

export default function EventMap({
  events,
  center,
}: {
  events: EventWithDistance[]
  center?: { lat: number; lng: number } | null
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markersRef = useRef<mapboxgl.Marker[]>([])
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN

  // Create the map once.
  useEffect(() => {
    if (!token || !containerRef.current || mapRef.current) return
    mapboxgl.accessToken = token
    mapRef.current = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: center ? [center.lng, center.lat] : SG_CENTER,
      zoom: center ? 12.5 : 11,
    })
    mapRef.current.addControl(new mapboxgl.NavigationControl(), 'top-right')
    return () => {
      mapRef.current?.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  // Re-plot markers whenever the event set changes.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    for (const e of events) {
      const meta = categoryMeta(e.category)
      const el = document.createElement('div')
      el.style.cssText = `width:18px;height:18px;border-radius:50%;border:2.5px solid #fff;background:${meta.hex};box-shadow:0 1px 4px rgba(0,0,0,0.3);cursor:pointer;`

      const popup = new mapboxgl.Popup({ offset: 16, maxWidth: '240px' }).setHTML(
        `<a href="/events/${e.id}" style="text-decoration:none;color:#1C1917;display:block;">
          ${
            e.cover_image_url
              ? `<img src="${e.cover_image_url}" style="width:100%;height:96px;object-fit:cover;" alt="" />`
              : ''
          }
          <div style="padding:10px 12px;">
            <div style="font-size:11px;font-weight:700;color:${meta.hex};">${meta.emoji} ${meta.label}</div>
            <div style="font-size:14px;font-weight:700;line-height:1.3;margin:2px 0 4px;">${escapeHtml(e.title)}</div>
            <div style="font-size:12px;color:#78716C;">${formatEventWhen(e.start_datetime, e.end_datetime)}</div>
            <div style="font-size:12px;font-weight:700;color:${e.is_free ? '#16A34A' : '#6B7280'};margin-top:4px;">${formatPrice(e.is_free, e.price_min, e.price_max)}</div>
          </div>
        </a>`
      )

      const marker = new mapboxgl.Marker(el)
        .setLngLat([e.lng, e.lat])
        .setPopup(popup)
        .addTo(map)
      markersRef.current.push(marker)
    }

    // Fit the map to the markers when there are several of them.
    if (events.length > 1) {
      const bounds = new mapboxgl.LngLatBounds()
      events.forEach((e) => bounds.extend([e.lng, e.lat]))
      map.fitBounds(bounds, { padding: 60, maxZoom: 14, duration: 400 })
    } else if (events.length === 1) {
      map.flyTo({ center: [events[0].lng, events[0].lat], zoom: 14 })
    }
  }, [events])

  if (!token) {
    return (
      <div className="h-full min-h-[400px] flex items-center justify-center bg-surface border border-border rounded-2xl text-center px-6">
        <p className="text-muted text-sm">
          Map needs a Mapbox token. Add{' '}
          <code className="text-text">NEXT_PUBLIC_MAPBOX_TOKEN</code> to your env
          to see event pins here.
        </p>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className="h-full min-h-[400px] w-full rounded-2xl overflow-hidden border border-border"
    />
  )
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
