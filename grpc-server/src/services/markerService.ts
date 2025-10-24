//MarkerService gRPC implementation
//Implements all RPC methods with Connect-RPC

import type { ConnectRouter } from '@connectrpc/connect'
import { MarkerService } from '../gen/markers_connect.js'
import { Marker } from '../gen/markers_pb.js'
import { store } from '../storage/jsonStore.js'
import { logger } from '../utils/logger.js'
import { markerToProto, markersToProto, protoToMarker } from '../utils/converters.js'

//Register MarkerService routes with Connect router
export function createMarkerRouter(router: ConnectRouter) {
  router.service(MarkerService, {
    //GetMarkersInBounds - Fetch markers within geographic bounds
    //Unary RPC: request -> response
    async getMarkersInBounds(req) {
      logger.info(
        'gRPC',
        `GetMarkersInBounds: bounds=[${req.swLat},${req.swLng}] to [${req.neLat},${req.neLng}]`
      )

      const markers = store.getMarkersInBounds(req.swLat, req.swLng, req.neLat, req.neLng)

      logger.info('gRPC', `GetMarkersInBounds: Returning ${markers.length} markers`)

      return {
        markers: markersToProto(markers),
      }
    },

    //StreamMarkerUpdates - Server-streaming RPC for real-time marker updates
    //This is the core gRPC streaming pattern with async generator
    async *streamMarkerUpdates() {
      logger.info('gRPC', 'StreamMarkerUpdates: Client connected to stream')

      // Queue for buffering updates
      const queue: Marker[] = []
      let resolver: (() => void) | null = null
      let closed = false

      // Register listener for marker updates
      const unsubscribe = store.onUpdate((marker) => {
        if (closed) return

        // Convert to proto Marker and add to queue
        const protoMarker = markerToProto(marker)

        queue.push(protoMarker)
        logger.info(
          'gRPC',
          `StreamMarkerUpdates: Queued update for ${marker.id} (queue size: ${queue.length})`
        )

        // Wake up the async iterator if waiting
        if (resolver) {
          resolver()
          resolver = null
        }
      })

      try {
        // Async generator loop - this is the real gRPC streaming
        while (!closed) {
          if (queue.length > 0) {
            // Yield buffered markers
            const marker = queue.shift()!
            logger.info('gRPC', `StreamMarkerUpdates: Streaming marker ${marker.id}`)
            yield marker
          } else {
            // Wait for next update
            await new Promise<void>((resolve) => {
              resolver = resolve
              // Add timeout to check if stream is still active
              setTimeout(() => {
                if (resolver === resolve) {
                  resolver = null
                  resolve()
                }
              }, 30000) // 30 second keep-alive
            })
          }
        }
      } finally {
        closed = true
        unsubscribe()
        logger.info('gRPC', 'StreamMarkerUpdates: Client disconnected from stream')
      }
    },

    //AddMarker - Create a new marker
    //Unary RPC: request -> response
    async addMarker(req) {
      logger.info('gRPC', `AddMarker: species=${req.species}, location=[${req.lat},${req.lng}]`)

      const marker = await store.addMarker({
        lat: req.lat,
        lng: req.lng,
        species: req.species,
        createdBy: req.createdBy,
        notes: req.notes,
        photoUrl: req.photoUrl,
      })

      logger.info('gRPC', `AddMarker: Created marker ${marker.id}`)

      return markerToProto(marker)
    },

    /**
     * UpdateMarker - Update an existing marker
     * Unary RPC: request -> response
     */
    async updateMarker(req) {
      logger.info('gRPC', `UpdateMarker: id=${req.id}`)

      const marker = await store.updateMarker(protoToMarker(req))

      logger.info('gRPC', `UpdateMarker: Updated marker ${marker.id}`)

      return markerToProto(marker)
    },

    //DeleteMarker - Delete a marker
    //Unary RPC: request -> empty response
    async deleteMarker(req) {
      logger.info('gRPC', `DeleteMarker: id=${req.id}`)

      await store.deleteMarker(req.id)

      logger.info('gRPC', `DeleteMarker: Deleted marker ${req.id}`)

      return {} // Empty response
    },
  })
}
