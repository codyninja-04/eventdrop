// Lightweight geocoding via the Mapbox Geocoding API, biased to Singapore.
// The organizer form uses this to turn a typed address into lat/lng + postal
// code without pulling in the full Google Places SDK on the client.

export interface GeocodeResult {
  address: string
  lat: number
  lng: number
  postal_code: string | null
}

const SG_BBOX = '103.6,1.16,104.1,1.48' // sw lng,lat, ne lng,lat

export async function geocodeAddress(query: string): Promise<GeocodeResult[]> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN
  if (!token || !query.trim()) return []

  const url =
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json` +
    `?access_token=${token}&country=sg&bbox=${SG_BBOX}&limit=5&types=poi,address,place`

  const res = await fetch(url)
  if (!res.ok) return []
  const json = await res.json()

  return (json.features || []).map((f: any): GeocodeResult => {
    const postal = (f.context || []).find((c: any) =>
      String(c.id).startsWith('postcode')
    )?.text
    return {
      address: f.place_name?.replace(', Singapore', '') ?? f.text,
      lng: f.center?.[0] ?? 0,
      lat: f.center?.[1] ?? 0,
      postal_code: postal ?? null,
    }
  })
}
