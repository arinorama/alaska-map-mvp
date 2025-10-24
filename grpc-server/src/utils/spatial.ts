//Spatial utilities for geographic calculations
//Handles dateline wrap and bounds checking

export interface Coordinates {
  lat: number
  lng: number
}

//Check if a point is within geographic bounds
export function isMarkerInBounds(
  point: Coordinates,
  swLat: number,
  swLng: number,
  neLat: number,
  neLng: number
): boolean {
  // Latitude check (always straightforward)
  const latInBounds = point.lat >= swLat && point.lat <= neLat

  if (!latInBounds) {
    return false
  }

  // Longitude check (handle dateline wrap-around)
  let lngInBounds: boolean

  if (swLng <= neLng) {
    // Normal case: bounds don't cross dateline (e.g., -168 to -134)
    lngInBounds = point.lng >= swLng && point.lng <= neLng
  } else {
    // Dateline wrap case: bounds cross 180 degree meridian (e.g., 176 to -176)
    lngInBounds = point.lng >= swLng || point.lng <= neLng
  }

  return lngInBounds
}
