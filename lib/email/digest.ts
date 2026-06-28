import type { EventWithDistance } from '@/lib/types'
import { categoryMeta } from '@/lib/categories'
import { formatEventWhen, formatPrice } from '@/lib/format'

// Inline-styled HTML so it survives Gmail/Outlook stripping <style> blocks.
// Kept deliberately plain: warm background, one accent, readable on mobile.
export function buildDigestEmailHtml(
  events: EventWithDistance[],
  appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://eventdrop.sg'
): string {
  const cards = events.map((e) => eventCard(e, appUrl)).join('')

  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#FAFAF9;font-family:Inter,Helvetica,Arial,sans-serif;color:#1C1917;">
    <div style="max-width:560px;margin:0 auto;padding:24px 16px;">
      <div style="font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#EA580C;">EventDrop</div>
      <h1 style="font-size:22px;line-height:1.3;margin:8px 0 4px;">${events.length} things happening near you this week</h1>
      <p style="color:#78716C;font-size:14px;margin:0 0 20px;">Hand-picked from your saved interests and your corner of Singapore.</p>
      ${cards}
      <a href="${appUrl}/discover" style="display:inline-block;margin-top:8px;background:#EA580C;color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:10px;">See everything on the map</a>
      <p style="color:#A8A29E;font-size:12px;margin-top:28px;line-height:1.6;">
        You are getting this because you turned on the weekly digest in EventDrop.
        <a href="${appUrl}/settings" style="color:#78716C;">Change your preferences</a> any time.
      </p>
    </div>
  </body>
</html>`
}

function eventCard(e: EventWithDistance, appUrl: string): string {
  const cat = categoryMeta(e.category)
  const price = formatPrice(e.is_free, e.price_min, e.price_max)
  const priceColor = e.is_free ? '#16A34A' : '#6B7280'
  const cover = e.cover_image_url
    ? `<img src="${e.cover_image_url}" width="100%" alt="" style="display:block;width:100%;height:140px;object-fit:cover;border-radius:12px 12px 0 0;" />`
    : ''

  return `
  <a href="${appUrl}/events/${e.id}" style="text-decoration:none;color:inherit;">
    <div style="background:#FFFFFF;border:1px solid #E7E5E4;border-radius:12px;overflow:hidden;margin-bottom:14px;">
      ${cover}
      <div style="padding:14px 16px;">
        <div style="font-size:12px;font-weight:600;color:${cat.hex};margin-bottom:4px;">${cat.emoji} ${cat.label}</div>
        <div style="font-size:16px;font-weight:700;line-height:1.3;margin-bottom:6px;">${escapeHtml(e.title)}</div>
        <div style="font-size:13px;color:#78716C;">${formatEventWhen(e.start_datetime, e.end_datetime)}</div>
        <div style="font-size:13px;color:#78716C;">${escapeHtml(e.venue_name)}</div>
        <div style="margin-top:8px;font-size:12px;font-weight:700;color:${priceColor};">${price}</div>
      </div>
    </div>
  </a>`
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
