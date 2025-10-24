/**
 * Simulates real-time marker updates for the WebSocket stream
 */

interface MockMarker {
  id: string
  lat: number
  lng: number
  species: string
  createdBy: string
  createdAt: number
  notes?: string
}

interface MockData {
  markers: MockMarker[]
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
 * Create a stream simulator that periodically generates marker updates
 */
export function createStreamSimulator(
  mockData: MockData,
  onUpdate: (marker: MockMarker) => void
) {
  let intervalId: NodeJS.Timeout | null = null
  let nextId = mockData.markers.length

  const start = () => {
    console.log('[Stream Simulator] Started')

    intervalId = setInterval(() => {
      // 70% update existing, 30% create new
      if (Math.random() < 0.7 && mockData.markers.length > 0) {
        // Update existing marker (simulate small movement)
        const randomIndex = Math.floor(Math.random() * mockData.markers.length)
        const marker = mockData.markers[randomIndex]

        const updated: MockMarker = {
          ...marker,
          lat: marker.lat + (Math.random() - 0.5) * 0.01,
          lng: marker.lng + (Math.random() - 0.5) * 0.01,
          notes: `Updated via stream at ${new Date().toISOString()}`,
        }

        mockData.markers[randomIndex] = updated
        onUpdate(updated)
        console.log('[Stream Simulator] Updated marker:', updated.id)
      } else {
        // Create new marker
        const newMarker: MockMarker = {
          id: `stream-${nextId++}`,
          lat: 51 + Math.random() * 20,
          lng: -180 + Math.random() * 50,
          species: SPECIES_LIST[Math.floor(Math.random() * SPECIES_LIST.length)],
          createdBy: 'stream-user@example.com',
          createdAt: Date.now(),
          notes: 'New sighting from real-time stream',
        }

        mockData.markers.push(newMarker)
        onUpdate(newMarker)
        console.log('[Stream Simulator] New marker:', newMarker.id)
      }
    }, 3000 + Math.random() * 2000) // 3-5 seconds between updates
  }

  const stop = () => {
    if (intervalId) {
      clearInterval(intervalId)
      intervalId = null
      console.log('[Stream Simulator] Stopped')
    }
  }

  return { start, stop }
}

