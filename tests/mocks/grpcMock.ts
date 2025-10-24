// Mock gRPC responses for testing

import type { Marker } from '../../src/types/marker'

export const mockMarkers: Marker[] = [
  {
    id: 'test-1',
    lat: 64.2,
    lng: -149.5,
    species: 'Reed Canarygrass',
    createdBy: 'test@example.com',
    createdAt: Date.now(),
    notes: 'Test marker 1',
  },
  {
    id: 'test-2',
    lat: 64.3,
    lng: -149.4,
    species: 'White Sweetclover',
    createdBy: 'test@example.com',
    createdAt: Date.now(),
    notes: 'Test marker 2',
  },
]

export const mockBounds = {
  sw: { lat: 64.0, lng: -150.0 },
  ne: { lat: 65.0, lng: -149.0 },
}

export const createMockMarker = (overrides?: Partial<Marker>): Marker => ({
  id: `mock-${Math.random().toString(36).slice(2, 11)}`,
  lat: 64.2,
  lng: -149.5,
  species: 'Test Species',
  createdBy: 'mock@example.com',
  createdAt: Date.now(),
  ...overrides,
})

