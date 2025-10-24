/**
 * Marker-specific utility functions
 * Centralizes common marker operations
 */

import type { Marker } from '@/types/marker'
import { SPECIES_COLORS } from '@/utils/constants'

// Get color for a species with fallback to 'Other'
export function getMarkerColor(species: string): string {
  return SPECIES_COLORS[species] || SPECIES_COLORS['Other']
}

// Format coordinates with specified precision
export function formatCoordinates(lat: number, lng: number, precision: number = 4): string {
  return `${lat.toFixed(precision)}, ${lng.toFixed(precision)}`
}

// Generate a temporary marker ID for optimistic updates
export function createTempMarkerId(): string {
  return `temp-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
}

/**
 * Validate marker data
 * Returns validation errors or null if valid
 */
export function validateMarker(marker: Partial<Marker>): string[] | null {
  const errors: string[] = []

  if (marker.lat === undefined || marker.lat < -90 || marker.lat > 90) {
    errors.push('Invalid latitude: must be between -90 and 90')
  }

  if (marker.lng === undefined || marker.lng < -180 || marker.lng > 180) {
    errors.push('Invalid longitude: must be between -180 and 180')
  }

  if (!marker.species || marker.species.trim() === '') {
    errors.push('Species is required')
  }

  if (!marker.createdBy || marker.createdBy.trim() === '') {
    errors.push('Created by is required')
  }

  return errors.length > 0 ? errors : null
}

// Check if a marker is valid
export function isValidMarker(marker: Partial<Marker>): boolean {
  return validateMarker(marker) === null
}

// Sanitize marker data before saving
export function sanitizeMarker(marker: Marker): Marker {
  return {
    ...marker,
    species: marker.species.trim(),
    notes: marker.notes?.trim(),
    createdBy: marker.createdBy.trim(),
  }
}
