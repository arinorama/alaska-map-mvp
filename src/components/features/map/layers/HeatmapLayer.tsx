// Heatmap visualization for zoom levels <= 6

import { useMap } from '@vis.gl/react-google-maps'
import { useEffect, useMemo, useRef, memo } from 'react'
import { useVisibleMarkers } from '@/stores/markerStore'
import { useUIStore } from '@/stores/uiStore'
import { logger } from '@/utils/logger'

export const HeatmapLayer = memo(function HeatmapLayer() {
  const map = useMap()
  const markers = useVisibleMarkers()
  const heatmapOpacity = useUIStore((state) => state.heatmapOpacity)
  const heatmapRef = useRef<google.maps.visualization.HeatmapLayer | null>(null)

  // Convert markers to heatmap data points
  const heatmapData = useMemo(() => {
    if (!markers || markers.length === 0) {
      return []
    }

    return markers.map((marker) => ({
      location: new google.maps.LatLng(marker.lat, marker.lng),
      weight: 1, // Could be adjusted based on species severity
    }))
  }, [markers])

  // Create heatmap instance once
  useEffect(() => {
    if (!map || !google.maps.visualization) {
      return
    }

    // Create heatmap on mount
    if (!heatmapRef.current) {
      heatmapRef.current = new google.maps.visualization.HeatmapLayer({
        radius: 25, // Balanced radius for visibility
        opacity: 0.65, // Visible but still shows map underneath
        // maxIntensity removed - let it scale naturally
      })
      heatmapRef.current.setMap(map)
      logger.debug('Heatmap', 'Layer created')
    }

    return () => {
      // Cleanup on unmount
      if (heatmapRef.current) {
        heatmapRef.current.setMap(null)
        heatmapRef.current = null
        logger.debug('Heatmap', 'Layer destroyed')
      }
    }
  }, [map])

  // Update heatmap data separately (no flicker)
  useEffect(() => {
    if (heatmapRef.current) {
      heatmapRef.current.setData(heatmapData)
      logger.debug('Heatmap', 'Data updated', heatmapData.length)
    }
  }, [heatmapData])

  // Update opacity dynamically
  useEffect(() => {
    if (heatmapRef.current) {
      heatmapRef.current.setOptions({
        opacity: heatmapOpacity / 100, // Convert 0-100 to 0-1
      })
    }
  }, [heatmapOpacity])

  return null
})

export default HeatmapLayer
