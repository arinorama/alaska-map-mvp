// WebSocket + HTTP client for mock server
// Connects to mock-server/server.ts via HTTP REST and WebSocket streaming

import type { MarkerServiceClient } from '@/grpc/mockClient'
import type { Bounds, Marker } from '@/types/marker'
import { BACKEND_CONFIG } from '@/utils/constants'
import { logger } from '@/utils/logger'

// Get URLs from configuration
const BASE_URL = String(BACKEND_CONFIG.WS_BASE_URL)
const WS_URL = `${BASE_URL.replace('http', 'ws')}${BACKEND_CONFIG.WS_STREAM_PATH}` as const

// WebSocket-based client implementation
export const wsClient: MarkerServiceClient = {
  // Fetch markers within bounds via HTTP GET
  async getMarkersInBounds(bounds: Bounds): Promise<Marker[]> {
    const params = new URLSearchParams({
      sw_lat: bounds.sw.lat.toString(),
      sw_lng: bounds.sw.lng.toString(),
      ne_lat: bounds.ne.lat.toString(),
      ne_lng: bounds.ne.lng.toString(),
    })

    try {
      const url = `${BASE_URL}/markers?${params.toString()}`
      const response = await fetch(url)

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = (await response.json()) as { markers: Marker[] }
      logger.info('WS', `Fetched ${data.markers.length} markers from server`)

      return data.markers
    } catch (error) {
      logger.error('WS', 'Failed to fetch markers', error)
      throw error
    }
  },

  // Stream marker updates via WebSocket
  async *streamMarkerUpdates(): AsyncIterable<Marker> {
    logger.info('WS', 'Connecting to WebSocket stream at', WS_URL)

    const ws = new WebSocket(WS_URL)

    // Wait for connection to open
    try {
      await new Promise<void>((resolve, reject) => {
        ws.onopen = () => {
          logger.info('WS', 'WebSocket connected successfully')
          resolve()
        }
        ws.onerror = (event) => {
          logger.error('WS', 'WebSocket connection error', event)
          reject(new Error('WebSocket connection failed'))
        }

        // Timeout after 5 seconds
        setTimeout(() => reject(new Error('WebSocket connection timeout')), 5000)
      })
    } catch (error) {
      logger.error('WS', 'Failed to connect to WebSocket', error)
      throw error
    }

    // Message queue and resolver for async iteration
    const messageQueue: Marker[] = []
    let resolveNext: ((value: IteratorResult<Marker>) => void) | null = null
    let connectionClosed = false
    let connectionError: Error | null = null

    // Handle incoming messages
    ws.onmessage = (event) => {
      try {
        const marker = JSON.parse(String(event.data)) as Marker
        logger.debug('WS', 'Received marker update', marker.id)

        if (resolveNext) {
          // Someone is waiting for a message
          resolveNext({ value: marker, done: false } as IteratorResult<Marker>)
          resolveNext = null
        } else {
          // Queue the message
          messageQueue.push(marker)
        }
      } catch (error) {
        logger.error('WS', 'Failed to parse WebSocket message', error)
      }
    }

    // Handle connection close
    ws.onclose = (event) => {
      logger.info('WS', `WebSocket closed (code: ${event.code}, reason: ${event.reason})`)
      connectionClosed = true

      if (resolveNext) {
        resolveNext({ value: undefined, done: true } as IteratorResult<Marker>)
        resolveNext = null
      }
    }

    // Handle errors
    ws.onerror = (event) => {
      logger.error('WS', 'WebSocket error', event)
      connectionError = new Error('WebSocket error occurred')

      if (resolveNext) {
        resolveNext({ value: undefined, done: true } as IteratorResult<Marker>)
        resolveNext = null
      }
    }

    // Async iterator: yield markers as they arrive
    try {
      while (!connectionClosed && !connectionError) {
        if (messageQueue.length > 0) {
          // Yield queued messages
          yield messageQueue.shift()!
        } else {
          // Wait for next message
          const result = await new Promise<IteratorResult<Marker>>((resolve) => {
            resolveNext = resolve

            // Check if connection was closed while waiting
            if (connectionClosed || connectionError) {
              resolve({ value: undefined, done: true } as IteratorResult<Marker>)
            }
          })

          if (result.done) {
            break
          }

          yield result.value
        }
      }
    } finally {
      // Cleanup: close WebSocket if still open
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close()
        logger.info('WS', 'WebSocket stream ended, connection closed')
      }
    }

    if (connectionError !== null) {
      throw connectionError as Error
    }

    logger.info('WS', 'WebSocket stream iteration complete')
  },

  // Add a new marker via HTTP POST
  async addMarker(markerData: Omit<Marker, 'id' | 'createdAt'>): Promise<Marker> {
    try {
      const response = await fetch(`${BASE_URL}/markers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(markerData),
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const marker = (await response.json()) as Marker
      logger.info('WS', 'Added marker via server', marker.id)

      return marker
    } catch (error) {
      logger.error('WS', 'Failed to add marker', error)
      throw error
    }
  },

  // Update an existing marker via HTTP PUT
  async updateMarker(marker: Marker): Promise<Marker> {
    try {
      const response = await fetch(`${BASE_URL}/markers/${marker.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(marker),
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const updated = (await response.json()) as Marker
      logger.info('WS', 'Updated marker via server', marker.id)

      return updated
    } catch (error) {
      logger.error('WS', 'Failed to update marker', error)
      throw error
    }
  },

  // Delete a marker via HTTP DELETE
  async deleteMarker(id: string): Promise<void> {
    try {
      const response = await fetch(`${BASE_URL}/markers/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      logger.info('WS', 'Deleted marker via server', id)
    } catch (error) {
      logger.error('WS', 'Failed to delete marker', error)
      throw error
    }
  },
}
