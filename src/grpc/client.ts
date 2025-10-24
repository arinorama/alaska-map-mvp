// gRPC Client for marker service

import type { Marker, Bounds } from '@/types/marker'
import { grpcClient as realGrpcClient } from '@/grpc/grpcClient'
import { mockClient, type MarkerServiceClient } from '@/grpc/mockClient'
import { wsClient } from '@/grpc/wsClient'
import { BACKEND_CONFIG } from '@/utils/constants'
import { withErrorHandling } from '@/utils/errorHandler'
import { logger } from '@/utils/logger'

// Get the appropriate client based on backend mode
function getClient(): MarkerServiceClient {
  const mode = BACKEND_CONFIG.MODE

  switch (mode) {
    case 'grpc':
      logger.info('gRPC', 'Using real gRPC client (Connect-RPC)')
      return realGrpcClient

    case 'ws-server':
      logger.info('gRPC', 'Using WebSocket + HTTP server (mock-server)')
      return wsClient

    case 'memory-mock':
      logger.info('gRPC', 'Using in-memory mock client')
      return mockClient

    default:
      logger.warn('gRPC', `Unknown backend mode "${String(mode)}", falling back to memory-mock`)
      return mockClient
  }
}

export const grpcClient = getClient()

// Fetch markers within geographic bounds
// Retries up to 3 times for network errors with exponential backoff
export async function getMarkersInBounds(bounds: Bounds): Promise<Marker[]> {
  return withErrorHandling(
    () => grpcClient.getMarkersInBounds(bounds),
    'gRPC.getMarkersInBounds',
    { retry: true } // Enable retry with default settings
  )
}

// Subscribe to real-time marker updates
export async function* streamMarkerUpdates(): AsyncIterable<Marker> {
  try {
    for await (const marker of grpcClient.streamMarkerUpdates()) {
      yield marker
    }
  } catch (error) {
    logger.error('gRPC', 'Stream error', error)
    throw error
  }
}

// Add a new marker (requires authentication)
// Retries network errors but not auth errors
export async function addMarker(marker: Omit<Marker, 'id' | 'createdAt'>): Promise<Marker> {
  return withErrorHandling(() => grpcClient.addMarker(marker), 'gRPC.addMarker', { retry: true })
}

// Update an existing marker (requires authentication)
// Retries network errors but not auth errors
export async function updateMarker(marker: Marker): Promise<Marker> {
  return withErrorHandling(() => grpcClient.updateMarker(marker), 'gRPC.updateMarker', {
    retry: true,
  })
}

// Delete a marker (requires authentication, owner only)
// Retries network errors but not auth errors
export async function deleteMarker(id: string): Promise<void> {
  return withErrorHandling(() => grpcClient.deleteMarker(id), 'gRPC.deleteMarker', { retry: true })
}
