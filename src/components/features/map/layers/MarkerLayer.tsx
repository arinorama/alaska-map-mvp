//Individual non-draggable markers for zoom levels 10-12

import { AdvancedMarker, Pin } from '@vis.gl/react-google-maps'
import React, { useCallback } from 'react'
import { useVisibleMarkers, useUIStore } from '@/stores'
import { markers as markerTokens } from '@/theme/tokens'
import { logger } from '@/utils/logger'
import { getMarkerColor } from '@/utils/marker'

export function MarkerLayer() {
  const markers = useVisibleMarkers()
  const setSelectedMarkerId = useUIStore((state) => state.setSelectedMarkerId)

  const handleMarkerClick = useCallback(
    (markerId: string) => {
      setSelectedMarkerId(markerId)
      logger.info('Marker', `Selected: ${markerId}`)
    },
    [setSelectedMarkerId]
  )

  if (!markers || markers.length === 0) {
    return null
  }

  return (
    <>
      {markers.map((marker) => (
        <AdvancedMarker
          key={marker.id}
          position={{ lat: marker.lat, lng: marker.lng }}
          onClick={() => handleMarkerClick(marker.id)}
          title={marker.species}
        >
          <Pin
            background={getMarkerColor(marker.species)}
            glyphColor={markerTokens.pin.default.glyphColor}
            borderColor={markerTokens.pin.default.borderColor}
            scale={markerTokens.pin.default.scale}
          />
        </AdvancedMarker>
      ))}
    </>
  )
}

// Memoize to prevent unnecessary re-renders
export default React.memo(MarkerLayer)
