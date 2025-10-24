// Mock gRPC client for development

import type { Marker, Bounds } from '@/types/marker'
import { logger } from '@/utils/logger'

// gRPC client interface
export interface MarkerServiceClient {
  getMarkersInBounds: (bounds: Bounds) => Promise<Marker[]>
  streamMarkerUpdates: () => AsyncIterable<Marker>
  addMarker: (marker: Omit<Marker, 'id' | 'createdAt'>) => Promise<Marker>
  updateMarker: (marker: Marker) => Promise<Marker>
  deleteMarker: (id: string) => Promise<void>
}

//Simulate network delay for realistic mock behavior
function mockDelay(min: number = 200, max: number = 300): Promise<void> {
  const delay = min + Math.random() * (max - min)
  return new Promise((resolve) => setTimeout(resolve, delay))
}

// Mock marker data for Alaska
// random species I found from internet, have no idea what these are :)
const MOCK_SPECIES = [
  'Reed Canarygrass',
  'White Sweetclover',
  'Bird Vetch',
  'Elodea',
  'Orange Hawkweed',
  'Spotted Knapweed',
]

// Generate mock markers across Alaska
function generateMockMarkers(count: number): Marker[] {
  const markers: Marker[] = []
  const baseTime = Date.now()

  for (let i = 0; i < count; i++) {
    // Alaska approximate bounds: 51-71 N, -180 to -130 W
    const lat = 51 + Math.random() * 20
    const lng = -180 + Math.random() * 50

    markers.push({
      id: `mock-${i}`,
      lat,
      lng,
      species: MOCK_SPECIES[Math.floor(Math.random() * MOCK_SPECIES.length)],
      createdBy: 'mock-user@example.com',
      createdAt: baseTime - Math.floor(Math.random() * 30 * 24 * 60 * 60 * 1000), // Last 30 days
      notes: Math.random() > 0.7 ? 'Observed near water source' : undefined,
    })
  }

  return markers
}

// Shared mock data store
const mockMarkers = generateMockMarkers(1000)
let nextId = mockMarkers.length

// Mock client implementation
export const mockClient: MarkerServiceClient = {
  // Get markers within bounds
  async getMarkersInBounds(bounds: Bounds): Promise<Marker[]> {
    // Simulate network delay
    await mockDelay(300, 500)

    // Filter markers within bounds
    const filtered = mockMarkers.filter((marker) => {
      return (
        marker.lat >= bounds.sw.lat &&
        marker.lat <= bounds.ne.lat &&
        marker.lng >= bounds.sw.lng &&
        marker.lng <= bounds.ne.lng
      )
    })

    logger.info('Mock', `Fetched ${filtered.length} markers in bounds`)
    return filtered
  },

  // Stream marker updates (simulates real-time updates)
  async *streamMarkerUpdates(): AsyncIterable<Marker> {
    logger.info('Mock', 'Starting marker update stream')

    while (true) {
      // Wait 2-5 seconds between updates
      await new Promise((resolve) => setTimeout(resolve, 2000 + Math.random() * 3000))

      // 70% chance of updating existing marker, 30% chance of new marker
      if (Math.random() < 0.7 && mockMarkers.length > 0) {
        // Update existing marker (simulate movement)
        const randomIndex = Math.floor(Math.random() * mockMarkers.length)
        const marker = mockMarkers[randomIndex]

        const updated: Marker = {
          ...marker,
          lat: marker.lat + (Math.random() - 0.5) * 0.01, // Small movement
          lng: marker.lng + (Math.random() - 0.5) * 0.01,
          notes: `Updated at ${new Date().toISOString()}`,
        }

        mockMarkers[randomIndex] = updated
        yield updated
      } else {
        // New marker
        const newMarker: Marker = {
          id: `mock-${nextId++}`,
          lat: 51 + Math.random() * 20,
          lng: -180 + Math.random() * 50,
          species: MOCK_SPECIES[Math.floor(Math.random() * MOCK_SPECIES.length)],
          createdBy: 'stream-user@example.com',
          createdAt: Date.now(),
          notes: 'Real-time update',
        }

        mockMarkers.push(newMarker)
        yield newMarker
      }
    }
  },

  // Add a new marker
  async addMarker(markerData: Omit<Marker, 'id' | 'createdAt'>): Promise<Marker> {
    // Simulate network delay
    await mockDelay(200, 300)

    const newMarker: Marker = {
      ...markerData,
      id: `mock-${nextId++}`,
      createdAt: Date.now(),
    }

    mockMarkers.push(newMarker)
    logger.info('Mock', 'Added marker', newMarker.id)

    return newMarker
  },

  // Update an existing marker
  async updateMarker(marker: Marker): Promise<Marker> {
    // Simulate network delay
    await mockDelay(200, 300)

    const index = mockMarkers.findIndex((m) => m.id === marker.id)

    if (index === -1) {
      throw new Error(`Marker ${marker.id} not found`)
    }

    mockMarkers[index] = marker
    logger.info('Mock', 'Updated marker', marker.id)

    return marker
  },

  // Delete a marker
  async deleteMarker(id: string): Promise<void> {
    // Simulate network delay
    await mockDelay(200, 300)

    const index = mockMarkers.findIndex((m) => m.id === id)

    if (index === -1) {
      throw new Error(`Marker ${id} not found`)
    }

    mockMarkers.splice(index, 1)
    logger.info('Mock', 'Deleted marker', id)
  },
}
