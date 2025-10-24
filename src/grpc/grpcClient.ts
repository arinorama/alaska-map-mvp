//Real gRPC client using Connect-RPC
//Connects to the gRPC server via gRPC-Web transport

import { createPromiseClient } from '@connectrpc/connect'
import { createGrpcWebTransport } from '@connectrpc/connect-web'
import { protoToMarker, protoToMarkers, markerToProto, partialMarkerToProto } from './converters'
import { MarkerService } from './gen/markers_connect'
import type { MarkerServiceClient } from './mockClient'
import type { Bounds, Marker } from '@/types/marker'
import { BACKEND_CONFIG } from '@/utils/constants'
import { logger } from '@/utils/logger'

// Create gRPC-Web transport
const transport = createGrpcWebTransport({
  baseUrl: BACKEND_CONFIG.GRPC_ENDPOINT || 'http://localhost:50051',
  // Use Connect protocol instead of gRPC-Web for better browser compatibility
  useBinaryFormat: false,
  // Enable for debugging
  // interceptors: [],
})

// Create typed client
const client = createPromiseClient(MarkerService, transport)

/**
 * Real gRPC client implementation
 * Uses Connect-RPC with gRPC-Web transport for browser compatibility
 */
export const grpcClient: MarkerServiceClient = {
  /**
   * Get markers within geographic bounds
   */
  async getMarkersInBounds(bounds: Bounds): Promise<Marker[]> {
    logger.info('gRPC', 'GetMarkersInBounds', bounds)

    try {
      const response = await client.getMarkersInBounds({
        swLat: bounds.sw.lat,
        swLng: bounds.sw.lng,
        neLat: bounds.ne.lat,
        neLng: bounds.ne.lng,
      })

      const markers = protoToMarkers(response.markers)

      logger.info('gRPC', `Fetched ${markers.length} markers from gRPC server`)
      return markers
    } catch (error) {
      logger.error('gRPC', 'GetMarkersInBounds failed', error)
      throw error
    }
  },

  //Stream real-time marker updates via server-streaming gRPC
  //This is a true gRPC server-streaming RPC
  async *streamMarkerUpdates(): AsyncIterable<Marker> {
    logger.info('gRPC', 'StreamMarkerUpdates: Connecting to server stream')

    try {
      // Server-streaming RPC - async iteration over stream
      for await (const protoMarker of client.streamMarkerUpdates({})) {
        const marker = protoToMarker(protoMarker)

        logger.debug('gRPC', 'StreamMarkerUpdates: Received marker', marker.id)
        yield marker
      }

      logger.info('gRPC', 'StreamMarkerUpdates: Stream ended')
    } catch (error) {
      logger.error('gRPC', 'StreamMarkerUpdates failed', error)
      throw error
    }
  },

  //Add a new marker
  async addMarker(markerData: Omit<Marker, 'id' | 'createdAt'>): Promise<Marker> {
    logger.info('gRPC', 'AddMarker', markerData)

    try {
      const response = await client.addMarker(partialMarkerToProto(markerData))
      const marker = protoToMarker(response)

      logger.info('gRPC', 'AddMarker: Created', marker.id)
      return marker
    } catch (error) {
      logger.error('gRPC', 'AddMarker failed', error)
      throw error
    }
  },

  //Update an existing marker
  async updateMarker(marker: Marker): Promise<Marker> {
    logger.info('gRPC', 'UpdateMarker', marker.id)

    try {
      const response = await client.updateMarker(markerToProto(marker))
      const updatedMarker = protoToMarker(response)

      logger.info('gRPC', 'UpdateMarker: Updated', updatedMarker.id)
      return updatedMarker
    } catch (error) {
      logger.error('gRPC', 'UpdateMarker failed', error)
      throw error
    }
  },

  //Delete a marker
  async deleteMarker(id: string): Promise<void> {
    logger.info('gRPC', 'DeleteMarker', id)

    try {
      await client.deleteMarker({ id })
      logger.info('gRPC', 'DeleteMarker: Deleted', id)
    } catch (error) {
      logger.error('gRPC', 'DeleteMarker failed', error)
      throw error
    }
  },
}
