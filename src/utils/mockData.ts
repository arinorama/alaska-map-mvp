/**
 * Centralized mock data factories for development
 * Single source of truth for test/mock data
 */

import type { User, Marker } from '@/types/marker'
import { createTempMarkerId } from '@/utils/marker'

// Create a mock user for development
export function createMockUser(): User {
  return {
    id: 'dev-user-123',
    email: 'developer@alaska-map.local',
    name: 'Development User',
    picture: undefined,
  }
}

// Create a mock auth token for development
export function createMockToken(): string {
  return `mock-token-${Date.now()}`
}

// Create a mock marker with random or specified data
export function createMockMarker(overrides?: Partial<Marker>): Marker {
  const species = [
    'Reed Canarygrass',
    'White Sweetclover',
    'Bird Vetch',
    'Elodea',
    'Orange Hawkweed',
    'Spotted Knapweed',
  ]

  return {
    id: createTempMarkerId(),
    lat: 64.2008 + (Math.random() - 0.5) * 10,
    lng: -149.4937 + (Math.random() - 0.5) * 20,
    species: species[Math.floor(Math.random() * species.length)],
    createdBy: 'developer@alaska-map.local',
    createdAt: Date.now(),
    notes: 'Mock marker for testing',
    ...overrides,
  }
}

// Create multiple mock markers
export function createMockMarkers(count: number): Marker[] {
  return Array.from({ length: count }, () => createMockMarker())
}
