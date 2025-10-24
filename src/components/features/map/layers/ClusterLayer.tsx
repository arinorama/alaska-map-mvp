// Clustered markers for zoom levels 7-9

import { MarkerClusterer } from '@googlemaps/markerclusterer'
import { useMap } from '@vis.gl/react-google-maps'
import { useEffect, useMemo, memo, useRef } from 'react'
import { useVisibleMarkers } from '@/stores'
import { markers as markerTokens } from '@/theme/tokens'
import { logger } from '@/utils/logger'
import { getMarkerColor } from '@/utils/marker'

export const ClusterLayer = memo(function ClusterLayer() {
  const map = useMap()
  const markers = useVisibleMarkers()
  const clustererRef = useRef<MarkerClusterer | null>(null)
  const markersRef = useRef<google.maps.marker.AdvancedMarkerElement[]>([])
  const markerIdMapRef = useRef<Map<string, google.maps.marker.AdvancedMarkerElement>>(new Map())

  // Create Google Maps Marker objects with diffing
  const googleMarkers = useMemo(() => {
    if (!map || !markers) {
      return []
    }

    const newMarkerIds = new Set(markers.map((m) => m.id))

    // Remove markers that are no longer visible
    for (const [id, gmMarker] of markerIdMapRef.current.entries()) {
      if (!newMarkerIds.has(id)) {
        google.maps.event.clearInstanceListeners(gmMarker)
        gmMarker.map = null // Map'ten kaldır
        markerIdMapRef.current.delete(id)
      }
    }

    // Create or reuse markers
    const newMarkers = markers.map((marker) => {
      // Reuse existing marker if it exists
      let gmMarker = markerIdMapRef.current.get(marker.id)

      if (!gmMarker) {
        // Create new marker only if it doesn't exist
        const color = getMarkerColor(marker.species)

        // Create a simple colored circle with better visibility
        const dotElement = document.createElement('div')
        dotElement.style.width = `${markerTokens.cluster.size.width}px`
        dotElement.style.height = `${markerTokens.cluster.size.height}px`
        dotElement.style.borderRadius = markerTokens.cluster.border.radius
        dotElement.style.backgroundColor = color
        dotElement.style.border = `${markerTokens.cluster.border.width}px solid ${markerTokens.cluster.border.color}`
        dotElement.style.boxShadow = markerTokens.cluster.shadow
        dotElement.style.cursor = markerTokens.cluster.cursor

        gmMarker = new google.maps.marker.AdvancedMarkerElement({
          position: { lat: marker.lat, lng: marker.lng },
          title: marker.species,
          content: dotElement,
        })

        markerIdMapRef.current.set(marker.id, gmMarker)
      }

      return gmMarker
    })

    markersRef.current = newMarkers
    return newMarkers
  }, [map, markers])

  // Initialize clusterer ONCE (only when map changes)
  useEffect(() => {
    if (!map) {
      return
    }

    clustererRef.current = new MarkerClusterer({
      map,
    })

    logger.info('Cluster', 'Clusterer instance created')

    // Copy refs at effect creation time for cleanup
    const markerIdMap = markerIdMapRef.current
    const currentMarkers = markersRef.current

    // Cleanup: destroy instance only when component unmounts or map changes
    return () => {
      if (clustererRef.current) {
        clustererRef.current.clearMarkers()
        clustererRef.current = null
        logger.info('Cluster', 'Clusterer instance destroyed')
      }

      // Clean up all marker listeners and cached instances
      for (const gmMarker of markerIdMap.values()) {
        google.maps.event.clearInstanceListeners(gmMarker)
        gmMarker.map = null // Map'ten kaldır
      }
      markerIdMap.clear()
      currentMarkers.length = 0
    }
  }, [map]) // Only recreate when map changes

  // Update markers with diffing (prevents flicker)
  useEffect(() => {
    if (!clustererRef.current) {
      return
    }

    // Get current markers that are actually in the clusterer
    // MarkerClusterer has internal markers array but not typed
    const clusterer = clustererRef.current as unknown as {
      markers?: google.maps.marker.AdvancedMarkerElement[]
    }
    const currentMarkers = clusterer.markers || []
    const currentMarkerSet = new Set(currentMarkers)
    const newMarkerSet = new Set(googleMarkers)

    // Find markers to remove (in clusterer but not in new list)
    const markersToRemove = currentMarkers.filter(
      (marker: google.maps.marker.AdvancedMarkerElement) => !newMarkerSet.has(marker)
    )

    // Find markers to add (in new list but not in clusterer)
    const markersToAdd = googleMarkers.filter(
      (marker: google.maps.marker.AdvancedMarkerElement) => !currentMarkerSet.has(marker)
    )

    // Only update if there are actual changes
    if (markersToRemove.length > 0 || markersToAdd.length > 0) {
      if (markersToRemove.length > 0) {
        clustererRef.current.removeMarkers(markersToRemove)
      }
      if (markersToAdd.length > 0) {
        clustererRef.current.addMarkers(markersToAdd)
      }
      logger.debug(
        'Cluster',
        `Markers updated: +${markersToAdd.length} -${markersToRemove.length} (total: ${googleMarkers.length})`
      )
    }
  }, [googleMarkers])

  return null // Clusters are rendered directly on the map
})

export default ClusterLayer
