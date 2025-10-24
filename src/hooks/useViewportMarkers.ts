// Hook for fetching and managing markers in the current viewport

import { useEffect, useState } from 'react'
import type { Bounds } from '@/types/marker'
import { getMarkersInBounds } from '@/grpc/client'
import { useMarkerStore, useVisibleMarkers } from '@/stores'
import { logger } from '@/utils/logger'
import { boundsLngDiff, normalizeLng } from '@/utils/spatial'

/**
 * Prefetch adjacent region in pan direction
 */
function prefetchAdjacentRegions(
  state: ReturnType<typeof useMarkerStore.getState>,
  currentBounds: Bounds
) {
  const { panDirection } = state

  if (!panDirection || !currentBounds) {
    return
  }

  // Calculate adjacent region in pan direction
  const latRange = currentBounds.ne.lat - currentBounds.sw.lat
  const lngRange = boundsLngDiff(currentBounds.sw.lng, currentBounds.ne.lng)

  const adjacentBounds: Bounds = {
    sw: {
      lat: currentBounds.sw.lat + latRange * panDirection.lat,
      lng: normalizeLng(currentBounds.sw.lng + lngRange * panDirection.lng),
    },
    ne: {
      lat: currentBounds.ne.lat + latRange * panDirection.lat,
      lng: normalizeLng(currentBounds.ne.lng + lngRange * panDirection.lng),
    },
  }

  // Check if already loaded
  if (state.isRegionLoaded(adjacentBounds)) {
    logger.debug('Viewport', '⏩ PREFETCH SKIP: Adjacent region already loaded')
    return
  }

  // Prefetch in background (don't show loading, ignore errors)
  logger.info('Viewport', '🔮 PREFETCH START: Loading adjacent region in background')
  getMarkersInBounds(adjacentBounds)
    .then((markers) => {
      const markerIds = markers.map((m) => m.id)
      state.addMarkersBatch(markers)
      state.markRegionAsLoaded(adjacentBounds, markerIds)
      logger.info('Viewport', `🔮 PREFETCH SUCCESS: ${markers.length} markers loaded`)
    })
    .catch((err) => {
      logger.debug('Viewport', '🔮 PREFETCH FAILED (silent)', err)
    })
}

export function useViewportMarkers(bounds: Bounds | null) {
  const [isFetching, setIsFetching] = useState(false)
  const [fetchError, setFetchError] = useState<string | null>(null)

  const updateViewport = useMarkerStore((state) => state.updateViewport)
  const visibleMarkers = useVisibleMarkers()

  useEffect(() => {
    if (!bounds) {
      return
    }

    const fetchMarkers = async () => {
      // 1. Check if this region is already loaded
      const state = useMarkerStore.getState()
      const isLoaded = state.isRegionLoaded(bounds)

      if (isLoaded) {
        // Bu bölge daha önce yüklendi, local tree'yi kullan
        const totalMarkers = state.tree.all().length
        logger.info(
          'Viewport',
          `✅ REGION CACHE HIT: ${totalMarkers} total markers in tree (RBush query will filter for viewport)`
        )
        updateViewport(bounds)
        return
      }

      // 2. New region - fetch from server
      setIsFetching(true)
      setFetchError(null)

      try {
        logger.info('Viewport', '❌ CACHE MISS: Fetching new region from API')
        const markers = await getMarkersInBounds(bounds)

        // Add to existing tree (don't replace!)
        const markerIds = markers.map((m) => m.id)
        state.addMarkersBatch(markers)
        state.markRegionAsLoaded(bounds, markerIds)
        updateViewport(bounds)

        const totalMarkers = state.tree.all().length
        logger.info(
          'Viewport',
          `✅ API SUCCESS: Loaded ${markers.length} new markers (total in tree: ${totalMarkers})`
        )

        // Detect pan direction and trigger prefetch
        state.detectPanDirection()
        prefetchAdjacentRegions(state, bounds)
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to fetch markers'
        logger.error('Viewport', 'Fetch error', error)
        setFetchError(errorMessage)
      } finally {
        setIsFetching(false)
      }
    }

    void fetchMarkers()
  }, [bounds, updateViewport])

  return {
    visibleMarkers,
    isFetching,
    fetchError,
  }
}
