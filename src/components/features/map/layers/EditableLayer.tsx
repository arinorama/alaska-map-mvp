// Draggable markers for zoom levels >= 13

import { AdvancedMarker, Pin } from '@vis.gl/react-google-maps'
import React, { useCallback } from 'react'
import { useVisibleMarkers, useMarkerStore, useIsAuthenticated, useUIStore } from '@/stores'
import { markers as markerTokens } from '@/theme/tokens'
import { logger } from '@/utils/logger'
import { getMarkerColor } from '@/utils/marker'

export function EditableLayer() {
  const markers = useVisibleMarkers()
  const isAuthenticated = useIsAuthenticated()
  const setSelectedMarkerId = useUIStore((state) => state.setSelectedMarkerId)
  const updateMarker = useMarkerStore((state) => state.updateMarker)
  const getMarkerById = useMarkerStore((state) => state.getMarkerById)

  const handleMarkerClick = useCallback(
    (markerId: string) => {
      setSelectedMarkerId(markerId)
      logger.info('Editable', `Selected: ${markerId}`)
    },
    [setSelectedMarkerId]
  )

  const handleDragEnd = useCallback(
    async (markerId: string, event: google.maps.MapMouseEvent) => {
      logger.debug('Editable', `Drag end started for marker: ${markerId}`)

      if (!event.latLng) {
        logger.debug('Editable', 'No latLng in event')
        return
      }

      const newLat = event.latLng.lat()
      const newLng = event.latLng.lng()
      logger.debug('Editable', `New position from event: ${newLat}, ${newLng}`)

      // Use getMarkerById to avoid markers array dependency
      const marker = getMarkerById(markerId)
      if (!marker) {
        logger.warn('Editable', `Marker not found: ${markerId}`)
        return
      }

      logger.debug(
        'Editable',
        `Current marker from store: ${marker.id} at ${marker.lat}, ${marker.lng}`
      )

      const updatedMarker = {
        ...marker,
        lat: newLat,
        lng: newLng,
      }

      logger.info('Editable', `Marker dragged: ${markerId}`, {
        lat: updatedMarker.lat,
        lng: updatedMarker.lng,
      })

      await updateMarker(updatedMarker)
      logger.debug('Editable', `Update completed for marker: ${markerId}`)
    },
    [getMarkerById, updateMarker]
  )

  if (!markers || markers.length === 0) {
    return null
  }

  logger.debug('Editable', `Rendering ${markers.length} markers`)

  return (
    <>
      {markers.map((marker) => {
        return (
          <AdvancedMarker
            key={marker.id}
            position={{ lat: marker.lat, lng: marker.lng }}
            draggable={isAuthenticated}
            onClick={() => handleMarkerClick(marker.id)}
            onDragStart={() => {
              logger.debug('Editable', `Drag start: ${marker.id}`)
            }}
            onDragEnd={(e) => {
              void handleDragEnd(marker.id, e)
            }}
            title={marker.species}
          >
            <Pin
              background={getMarkerColor(marker.species)}
              glyphColor={markerTokens.pin.editable.glyphColor}
              borderColor={
                isAuthenticated
                  ? markerTokens.pin.editable.borderColorAuthenticated
                  : markerTokens.pin.editable.borderColor
              }
              scale={markerTokens.pin.editable.scale}
            >
              {isAuthenticated && (
                <span style={{ fontSize: markerTokens.pin.editable.glyphSize }}>
                  {markerTokens.pin.editable.glyph}
                </span>
              )}
            </Pin>
          </AdvancedMarker>
        )
      })}
    </>
  )
}

// Memoize to prevent unnecessary re-renders
export default React.memo(EditableLayer)
