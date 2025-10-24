/**
 * Mock marker data for Alaska
 */

interface MockMarker {
  id: string
  lat: number
  lng: number
  species: string
  createdBy: string
  createdAt: number
  notes?: string
  photoUrl?: string
}

const SPECIES_LIST = [
  'Reed Canarygrass',
  'White Sweetclover',
  'Bird Vetch',
  'Elodea',
  'Orange Hawkweed',
  'Spotted Knapweed',
]

/**
 * Generate mock markers across Alaska
 * Alaska bounds: ~51-71°N, ~-180 to -130°W
 */
function generateMockMarkers(count: number): MockMarker[] {
  const markers: MockMarker[] = []
  const now = Date.now()

  for (let i = 0; i < count; i++) {
    // Distribute markers across Alaska with some clustering
    const clusterLat = 51 + Math.random() * 20
    const clusterLng = -180 + Math.random() * 50
    
    // Add some randomness around cluster center
    const lat = clusterLat + (Math.random() - 0.5) * 2
    const lng = clusterLng + (Math.random() - 0.5) * 2

    markers.push({
      id: `mock-${i.toString().padStart(6, '0')}`,
      lat,
      lng,
      species: SPECIES_LIST[Math.floor(Math.random() * SPECIES_LIST.length)],
      createdBy: `user${Math.floor(Math.random() * 10)}@example.com`,
      createdAt: now - Math.floor(Math.random() * 30 * 24 * 60 * 60 * 1000), // Last 30 days
      notes: Math.random() > 0.7 ? 'Observed near water source' : undefined,
    })
  }

  return markers
}

// Generate initial dataset
export const mockData = {
  markers: generateMockMarkers(1000),
}

console.log(`[Mock Data] Generated ${mockData.markers.length} markers`)

