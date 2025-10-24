import type { Marker, Bounds } from '@/types/marker'
import type { RBushNode, BBox } from '@/types/spatial'

// Convert a Marker to an RBush spatial index node
// RBush uses minX/minY/maxX/maxY format for bounding boxes
// For point data, min and max are the same
// Only stores coordinates and ID - marker data stored separately
export function markerToRBushNode(marker: Marker): RBushNode {
  return {
    minX: marker.lng,
    minY: marker.lat,
    maxX: marker.lng,
    maxY: marker.lat,
    id: marker.id,
  }
}

// Convert multiple markers to RBush nodes for bulk loading
export function markersToRBushNodes(markers: Marker[]): RBushNode[] {
  return markers.map(markerToRBushNode)
}

// Convert geographic Bounds to RBush BBox format for spatial queries
// IMPORTANT: RBush cannot handle dateline wrap (minX > maxX)
// For dateline wrap cases, we expand to full longitude range
export function boundsToBBox(bounds: Bounds): BBox {
  // Check for dateline wrap
  if (bounds.sw.lng > bounds.ne.lng) {
    // Dateline wrap detected (e.g., sw: 170, ne: -170)
    // RBush cannot query across dateline in a single query
    // Solution: Use full longitude range to ensure we get all markers
    // This may return extra markers but ensures nothing is missed
    // The viewport filtering will happen after in updateViewport
    return {
      minX: -180,
      minY: bounds.sw.lat,
      maxX: 180,
      maxY: bounds.ne.lat,
    }
  }

  // Normal case: no dateline wrap
  return {
    minX: bounds.sw.lng,
    minY: bounds.sw.lat,
    maxX: bounds.ne.lng,
    maxY: bounds.ne.lat,
  }
}

// Generate a unique key from bounds for comparison/debugging
// Rounds coordinates to 3 decimal places (approx. 111m precision)
export function getViewportKey(bounds: Bounds): string {
  const swLat = bounds.sw.lat.toFixed(3)
  const swLng = bounds.sw.lng.toFixed(3)
  const neLat = bounds.ne.lat.toFixed(3)
  const neLng = bounds.ne.lng.toFixed(3)
  return `${swLat}:${swLng}:${neLat}:${neLng}`
}

/**
 * Check if a marker is within the given bounds (dateline aware)
 * Useful for filtering RBush results
 */
export function isMarkerInBounds(marker: Marker, bounds: Bounds): boolean {
  // Latitude check (simple)
  if (marker.lat < bounds.sw.lat || marker.lat > bounds.ne.lat) {
    return false
  }

  // Longitude check (dateline aware)
  if (bounds.sw.lng <= bounds.ne.lng) {
    // Normal case: no dateline wrap
    return marker.lng >= bounds.sw.lng && marker.lng <= bounds.ne.lng
  } else {
    // Dateline wrap: marker must be either east of sw OR west of ne
    return marker.lng >= bounds.sw.lng || marker.lng <= bounds.ne.lng
  }
}

// Calculate the distance between two points using Haversine formula
// Returns distance in kilometers
export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371 // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1)
  const dLng = toRadians(lng2 - lng1)

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2)

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180)
}

// Calculate the center point of geographic bounds
export function getBoundsCenter(bounds: Bounds): { lat: number; lng: number } {
  return {
    lat: (bounds.sw.lat + bounds.ne.lat) / 2,
    lng: (bounds.sw.lng + bounds.ne.lng) / 2,
  }
}

// Expand bounds by a given factor (e.g., 1.5 = 150% of original size)
// Useful for pre-fetching markers in a larger area
export function expandBounds(bounds: Bounds, factor: number): Bounds {
  const center = getBoundsCenter(bounds)
  const latDiff = bounds.ne.lat - bounds.sw.lat
  const lngDiff = bounds.ne.lng - bounds.sw.lng

  const newLatDiff = latDiff * factor
  const newLngDiff = lngDiff * factor

  return {
    sw: {
      lat: center.lat - newLatDiff / 2,
      lng: center.lng - newLngDiff / 2,
    },
    ne: {
      lat: center.lat + newLatDiff / 2,
      lng: center.lng + newLngDiff / 2,
    },
  }
}

// Region Tracking Utilities with International Date Line Support
// Normalize longitude to [-180, 180] range
export function normalizeLng(lng: number): number {
  while (lng > 180) {
    lng -= 360
  }
  while (lng < -180) {
    lng += 360
  }
  return lng
}

// Calculate longitude difference (dateline aware)
// Returns positive value representing the span
export function boundsLngDiff(swLng: number, neLng: number): number {
  if (swLng <= neLng) {
    return neLng - swLng
  } else {
    // Dateline wrap: e.g., 176 to -115 = (180-176) + (180-115) = 4 + 65 = 69
    return 180 - swLng + (neLng + 180)
  }
}

// Check if outer bounds contain inner bounds (dateline aware)
export function boundsContain(outer: Bounds, inner: Bounds): boolean {
  // Latitude check (simple)
  const latContained = outer.sw.lat <= inner.sw.lat && outer.ne.lat >= inner.ne.lat

  if (!latContained) {
    return false
  }

  // Longitude check (dateline aware)
  return boundsLngContain(outer.sw.lng, outer.ne.lng, inner.sw.lng, inner.ne.lng)
}

// Check if outer longitude range contains inner range (dateline aware)
function boundsLngContain(
  outerSw: number,
  outerNe: number,
  innerSw: number,
  innerNe: number
): boolean {
  const outerWraps = outerSw > outerNe
  const innerWraps = innerSw > innerNe

  if (!outerWraps && !innerWraps) {
    // Normal case: both don't wrap
    return outerSw <= innerSw && outerNe >= innerNe
  } else if (outerWraps && !innerWraps) {
    // Outer wraps, inner doesn't
    // Inner must be either in eastern part (>= outerSw) or western part (<= outerNe)
    return innerSw >= outerSw || innerNe <= outerNe
  } else if (outerWraps && innerWraps) {
    // Both wrap
    return outerSw <= innerSw && outerNe >= innerNe
  } else {
    // Inner wraps but outer doesn't - impossible to contain
    return false
  }
}

// Check if two bounds overlap (dateline aware)
export function boundsOverlap(b1: Bounds, b2: Bounds): boolean {
  // Latitude overlap
  const latOverlap = b1.sw.lat <= b2.ne.lat && b1.ne.lat >= b2.sw.lat

  if (!latOverlap) {
    return false
  }

  // Longitude overlap (dateline aware)
  return boundsLngOverlap(b1.sw.lng, b1.ne.lng, b2.sw.lng, b2.ne.lng)
}

// Check if two longitude ranges overlap (dateline aware)
function boundsLngOverlap(sw1: number, ne1: number, sw2: number, ne2: number): boolean {
  const wraps1 = sw1 > ne1
  const wraps2 = sw2 > ne2

  if (!wraps1 && !wraps2) {
    // Normal case
    return sw1 <= ne2 && ne1 >= sw2
  } else if (wraps1 && !wraps2) {
    // First wraps, second doesn't
    return sw2 <= ne1 || ne2 >= sw1
  } else if (!wraps1 && wraps2) {
    // Second wraps, first doesn't
    return sw1 <= ne2 || ne1 >= sw2
  } else {
    // Both wrap - they always overlap
    return true
  }
}

// Calculate the area of bounds (simple approximation)
export function boundsArea(bounds: Bounds): number {
  const latDiff = bounds.ne.lat - bounds.sw.lat
  const lngDiff = boundsLngDiff(bounds.sw.lng, bounds.ne.lng)
  return latDiff * lngDiff
}

// Calculate intersection of two bounds (dateline aware)
// Returns null if they don't overlap
export function boundsIntersection(b1: Bounds, b2: Bounds): Bounds | null {
  if (!boundsOverlap(b1, b2)) {
    return null
  }

  // Latitude intersection (simple)
  const swLat = Math.max(b1.sw.lat, b2.sw.lat)
  const neLat = Math.min(b1.ne.lat, b2.ne.lat)

  // Longitude intersection (dateline aware)
  const lngIntersection = boundsLngIntersection(b1.sw.lng, b1.ne.lng, b2.sw.lng, b2.ne.lng)

  if (!lngIntersection) {
    return null
  }

  return {
    sw: { lat: swLat, lng: lngIntersection.sw },
    ne: { lat: neLat, lng: lngIntersection.ne },
  }
}

// Calculate longitude intersection (dateline aware)
function boundsLngIntersection(
  sw1: number,
  ne1: number,
  sw2: number,
  ne2: number
): { sw: number; ne: number } | null {
  const wraps1 = sw1 > ne1
  const wraps2 = sw2 > ne2

  if (!wraps1 && !wraps2) {
    // Normal case
    const sw = Math.max(sw1, sw2)
    const ne = Math.min(ne1, ne2)
    return sw <= ne ? { sw, ne } : null
  } else if (wraps1 && !wraps2) {
    // First wraps: [sw1...180, -180...ne1], second: [sw2...ne2]
    if (sw2 >= sw1) {
      // Second is in eastern part
      return { sw: sw2, ne: Math.min(180, ne2) }
    } else if (ne2 <= ne1) {
      // Second is in western part
      return { sw: Math.max(-180, sw2), ne: ne2 }
    } else {
      // Second spans across, take the wrap-around intersection
      return { sw: sw1, ne: ne1 }
    }
  } else if (!wraps1 && wraps2) {
    // Second wraps: [sw2...180, -180...ne2], first: [sw1...ne1]
    return boundsLngIntersection(sw2, ne2, sw1, ne1)
  } else {
    // Both wrap
    const sw = Math.max(sw1, sw2)
    const ne = Math.min(ne1, ne2)
    return { sw, ne }
  }
}

// Calculate what percentage of viewport is covered by loaded regions
export function calculateOverlapPercentage(viewport: Bounds, loadedRegions: Bounds[]): number {
  const viewportArea = boundsArea(viewport)
  if (viewportArea === 0) {
    return 0
  }

  if (loadedRegions.length === 0) {
    return 0
  }

  // Sort regions by area (largest first) to handle nested regions correctly
  const sortedByArea = [...loadedRegions].sort((a, b) => boundsArea(b) - boundsArea(a))

  // Filter out regions that are fully contained by other larger regions
  // This prevents double-counting when regions are nested
  const deduplicatedRegions = sortedByArea.filter((region, idx) => {
    // Check if this region is contained by any larger region (earlier in sorted array)
    return !sortedByArea.slice(0, idx).some((largerRegion) => boundsContain(largerRegion, region))
  })

  let coveredArea = 0

  // Calculate union of all overlapping regions (now deduplicated)
  for (const region of deduplicatedRegions) {
    if (boundsOverlap(viewport, region)) {
      const intersection = boundsIntersection(viewport, region)
      if (intersection) {
        coveredArea += boundsArea(intersection)
      }
    }
  }

  return Math.min(1, coveredArea / viewportArea)
}

// Check if two bounds are equal
export function boundsEqual(b1: Bounds, b2: Bounds): boolean {
  return (
    b1.sw.lat === b2.sw.lat &&
    b1.sw.lng === b2.sw.lng &&
    b1.ne.lat === b2.ne.lat &&
    b1.ne.lng === b2.ne.lng
  )
}
