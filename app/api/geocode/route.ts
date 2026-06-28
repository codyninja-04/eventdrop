import { NextResponse } from 'next/server'
import { geocodeAddress } from '@/lib/geocode'

export const dynamic = 'force-dynamic'

// Thin proxy over the Mapbox geocoder. Keeping it server-side means the token
// stays out of view in the network tab and we can add caching later.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim() ?? ''
  if (!q) return NextResponse.json({ results: [] })

  const results = await geocodeAddress(q)
  return NextResponse.json({ results })
}
