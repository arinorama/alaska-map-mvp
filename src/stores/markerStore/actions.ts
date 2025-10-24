import RBush from 'rbush'
import type { MarkerStore, MarkerActions } from './types'
import type { RBushNode } from '@/types/spatial'
import type { StateCreator } from 'zustand'
import * as grpcClient from '@/grpc/client'
import {
  RBUSH_REBUILD_THRESHOLD,
  REGION_CACHE_CONFIG,
  OVERLAP_THRESHOLD,
  PREFETCH_TRIGGER,
} from '@/utils/constants'
import { logger } from '@/utils/logger'
import {
  markerToRBushNode,
  markersToRBushNodes,
  boundsToBBox,
  boundsContain,
  calculateOverlapPercentage,
  boundsEqual,
  getBoundsCenter,
  boundsLngDiff,
  isMarkerInBounds,
} from '@/utils/spatial'
import { refreshViewport, updateTreeNode, removeTreeNode } from '@/utils/store'

//Marker CRUD actions
export const createMarkerActions: StateCreator<MarkerStore, [], [], MarkerActions> = (
  set,
  get
) => ({
  // Replace all markers ( on initial load)
  // Using RBush bulk loading for better performance
  setMarkers: (markers) => {
    // Create data storage map
    const markerData = new Map(markers.map((marker) => [marker.id, marker]))

    // Create minimal spatial index nodes
    const nodes = markersToRBushNodes(markers)

    // Rebuild tree with bulk loading (faster than individual inserts)
    const newTree = new RBush<RBushNode>()
    newTree.load(nodes)

    set({ markerData, tree: newTree })

    // Update visible markers if viewport is set
    const { currentBounds } = get()
    if (currentBounds) {
      get().updateViewport(currentBounds)
    }
  },

  // Add a single marker (optimistic update + API call)
  addMarker: async (marker) => {
    const { markerData, tree, currentBounds } = get()

    // Optimistic update - add to data storage
    const newMarkerData = new Map(markerData)
    newMarkerData.set(marker.id, marker)
    set({ markerData: newMarkerData })

    // Add minimal node to spatial index
    const node = markerToRBushNode(marker)
    tree.insert(node)

    // Refresh viewport
    refreshViewport(tree, newMarkerData, currentBounds, set)

    try {
      // Make API call to persist marker
      const savedMarker = await grpcClient.addMarker({
        lat: marker.lat,
        lng: marker.lng,
        species: marker.species,
        notes: marker.notes,
        createdBy: marker.createdBy,
      })

      // Update with server-assigned ID if different
      if (savedMarker.id !== marker.id) {
        removeTreeNode(tree, node)
        const newNode = markerToRBushNode(savedMarker)
        tree.insert(newNode)

        const updatedMarkerData = new Map(get().markerData)
        updatedMarkerData.delete(marker.id)
        updatedMarkerData.set(savedMarker.id, savedMarker)
        set({ markerData: updatedMarkerData })

        // Update visible markers again with new ID
        const { currentBounds } = get()
        refreshViewport(tree, updatedMarkerData, currentBounds, set)
      }

      logger.info('Store', `Marker persisted: ${savedMarker.id}`)
    } catch (error) {
      logger.error('Store', 'Failed to persist marker', error)
      // Rollback optimistic update
      const rollbackMarkerData = new Map(get().markerData)
      rollbackMarkerData.delete(marker.id)
      removeTreeNode(tree, node)
      set({ markerData: rollbackMarkerData })

      // Update visible markers after rollback
      const { currentBounds } = get()
      refreshViewport(tree, rollbackMarkerData, currentBounds, set)

      throw error
    }
  },

  // Update an existing marker
  updateMarker: async (marker) => {
    logger.debug('Store', `Received marker update: ${marker.id}`)

    const { markerData, tree } = get()

    const existingMarker = markerData.get(marker.id)
    if (!existingMarker) {
      logger.warn('Store', `Marker ${marker.id} not found for update`)
      return
    }

    logger.debug(
      'Store',
      `Existing marker: ${existingMarker.id} at ${existingMarker.lat}, ${existingMarker.lng}`
    )

    // Update data storage (always)
    const newMarkerData = new Map(markerData)
    newMarkerData.set(marker.id, marker)
    set({ markerData: newMarkerData })

    // Check if coordinates changed - only update tree if needed
    const coordsChanged = existingMarker.lat !== marker.lat || existingMarker.lng !== marker.lng

    let oldNode: RBushNode | undefined
    let newNode: RBushNode | undefined

    if (coordsChanged) {
      logger.debug('Store', `Coordinates changed, updating tree`)
      oldNode = markerToRBushNode(existingMarker)
      newNode = markerToRBushNode(marker)
      updateTreeNode(tree, newNode, oldNode)
    } else {
      logger.debug('Store', `Coordinates unchanged, skipping tree update`)
    }

    logger.debug('Store', 'MarkerData updated, refreshing viewport')

    // Refresh viewport
    refreshViewport(tree, newMarkerData, get().currentBounds, set)

    logger.debug('Store', `${get().visibleMarkerIds.length} visible markers after refresh`)

    try {
      // Make API call to persist update
      logger.debug('Store', `Sending update to API: ${marker.id}`)
      await grpcClient.updateMarker(marker)
      logger.info('Store', `Marker updated: ${marker.id}`)
    } catch (error) {
      logger.error('Store', 'Failed to update marker', error)
      // Rollback data
      const rollbackMarkerData = new Map(get().markerData)
      rollbackMarkerData.set(marker.id, existingMarker)
      set({ markerData: rollbackMarkerData })

      // Rollback tree if it was updated
      if (coordsChanged && oldNode && newNode) {
        updateTreeNode(tree, oldNode, newNode)
      }

      // Update visible markers after rollback
      refreshViewport(tree, rollbackMarkerData, get().currentBounds, set)

      throw error
    }
  },

  // Delete marker
  deleteMarker: async (id) => {
    const { markerData, tree } = get()

    const marker = markerData.get(id)
    if (!marker) {
      logger.warn('Store', `Marker ${id} not found for deletion`)
      return
    }

    // Optimistic delete - remove from data storage
    const newMarkerData = new Map(markerData)
    newMarkerData.delete(id)
    set({ markerData: newMarkerData })

    // Remove from spatial index
    const node = markerToRBushNode(marker)
    removeTreeNode(tree, node)

    // Refresh viewport
    refreshViewport(tree, newMarkerData, get().currentBounds, set)

    try {
      // Make API call to delete marker
      await grpcClient.deleteMarker(id)
      logger.info('Store', `Marker deleted: ${id}`)
    } catch (error) {
      logger.error('Store', 'Failed to delete marker', error)
      // Rollback deletion
      const rollbackMarkerData = new Map(get().markerData)
      rollbackMarkerData.set(id, marker)
      set({ markerData: rollbackMarkerData })

      tree.insert(node)

      // Update visible markers after rollback
      refreshViewport(tree, rollbackMarkerData, get().currentBounds, set)

      throw error
    }
  },

  // Batch update markers (for streaming updates)
  // Optimizes RBush updates based on batch size
  updateMarkersBatch: (updates) => {
    const { markerData, tree } = get()

    if (updates.length === 0) {
      return
    }

    const newMarkerData = new Map(markerData)
    let hasDataChanges = false
    let hasTreeChanges = false

    // For large batches (200+), rebuild the tree for better performance
    if (updates.length >= RBUSH_REBUILD_THRESHOLD) {
      logger.info('Store', `Large batch detected (${updates.length}), rebuilding RBush tree`)

      // Merge updates into data storage
      for (const marker of updates) {
        const existing = newMarkerData.get(marker.id)
        if (!existing || JSON.stringify(existing) !== JSON.stringify(marker)) {
          newMarkerData.set(marker.id, marker)
          hasDataChanges = true
          // If coordinates changed or new marker, need tree rebuild
          if (!existing || existing.lat !== marker.lat || existing.lng !== marker.lng) {
            hasTreeChanges = true
          }
        }
      }

      if (hasDataChanges) {
        if (hasTreeChanges) {
          // Rebuild tree with bulk loading (only if coordinates changed)
          const newTree = new RBush<RBushNode>()
          const allNodes = Array.from(newMarkerData.values()).map(markerToRBushNode)
          newTree.load(allNodes)
          set({ markerData: newMarkerData, tree: newTree })
        } else {
          // Only data changed, tree unchanged
          set({ markerData: newMarkerData })
        }

        // Update visible markers
        const { currentBounds } = get()
        if (currentBounds) {
          const currentTree = hasTreeChanges ? get().tree : tree
          refreshViewport(currentTree, newMarkerData, currentBounds, set)
        }
      }
    } else {
      // For small batches, update incrementally
      for (const marker of updates) {
        const existing = newMarkerData.get(marker.id)

        if (!existing) {
          // New marker: insert to data and tree
          const newNode = markerToRBushNode(marker)
          tree.insert(newNode)
          newMarkerData.set(marker.id, marker)
          hasDataChanges = true
        } else if (JSON.stringify(existing) !== JSON.stringify(marker)) {
          // Changed marker: update data
          newMarkerData.set(marker.id, marker)
          hasDataChanges = true

          // Only update tree if coordinates changed
          if (existing.lat !== marker.lat || existing.lng !== marker.lng) {
            tree.remove(markerToRBushNode(existing), (a, b) => a.id === b.id)
            const newNode = markerToRBushNode(marker)
            tree.insert(newNode)
          }
        }
      }

      if (hasDataChanges) {
        set({ markerData: newMarkerData })

        // Update visible markers
        const { currentBounds } = get()
        if (currentBounds) {
          refreshViewport(tree, newMarkerData, currentBounds, set)
        }
      }
    }
  },

  // Update viewport and recalculate visible markers using RBush
  // Optimized to prevent unnecessary re-renders when markers aren't changed
  updateViewport: (bounds) => {
    const { tree, markerData, visibleMarkerIds: currentVisibleIds } = get()

    // Query RBush for marker IDs in viewport
    const bbox = boundsToBBox(bounds)
    const nodes = tree.search(bbox)

    // Filter results for dateline wrap cases by checking marker data
    // boundsToBBox may return full longitude range, so we need to filter
    const visibleMarkerIds = nodes
      .map((node) => node.id)
      .filter((id) => {
        const marker = markerData.get(id)
        return marker && isMarkerInBounds(marker, bounds)
      })

    logger.debug(
      'Store',
      `🔍 RBUSH QUERY: Found ${visibleMarkerIds.length} markers in viewport (${tree.all().length} total in tree)`
    )

    // Optimization: Check if the new marker IDs are actually different
    const idsChanged =
      currentVisibleIds.length !== visibleMarkerIds.length ||
      !currentVisibleIds.every((id, i) => id === visibleMarkerIds[i])

    set({
      visibleMarkerIds: idsChanged ? visibleMarkerIds : currentVisibleIds,
      currentBounds: bounds,
    })
  },

  // Set previous marker ID for viewport restore
  setPreviousMarkerId: (id) => {
    set({ previousMarkerId: id })
  },

  // Set previous viewport for restore
  setPreviousViewport: (viewport) => {
    set({ previousViewport: viewport })
  },

  // Get a marker by ID
  getMarkerById: (id) => {
    const marker = get().markerData.get(id)
    logger.debug('Store', `getMarkerById: ${id} ${marker ? 'found' : 'not found'}`)
    return marker
  },

  // Clear all marker data (useful for logout)
  clearAll: () => {
    set({
      markerData: new Map(),
      tree: new RBush<RBushNode>(),
      visibleMarkerIds: [],
      currentBounds: null,
      previousMarkerId: null,
      previousViewport: null,
      loadedRegions: [],
      lastViewportCenter: null,
      panDirection: null,
    })
  },

  // Region tracking: Add markers incrementally (append, not replace)
  addMarkersBatch: (markers) => {
    const { markerData, tree } = get()

    if (markers.length === 0) {
      return
    }

    // Filter out duplicates
    const newMarkers = markers.filter((m) => !markerData.has(m.id))

    if (newMarkers.length === 0) {
      logger.info('Store', 'No new markers to add (all duplicates)')
      return
    }

    // Add to data storage
    const newMarkerData = new Map(markerData)
    newMarkers.forEach((marker) => newMarkerData.set(marker.id, marker))

    // Convert to minimal nodes for tree
    const newNodes = markersToRBushNodes(newMarkers)

    // Insert into tree
    newNodes.forEach((node) => tree.insert(node))

    set({ markerData: newMarkerData })

    logger.info(
      'Store',
      `Added ${newMarkers.length} new markers (${markers.length - newMarkers.length} duplicates skipped)`
    )

    // Update viewport if needed
    const { currentBounds } = get()
    if (currentBounds) {
      refreshViewport(tree, newMarkerData, currentBounds, set)
    }
  },

  // Region tracking: Check if region is already loaded (with overlap detection)
  isRegionLoaded: (bounds) => {
    const { loadedRegions } = get()

    if (loadedRegions.length === 0) {
      return false
    }

    // Check if fully contained
    const fullyContained = loadedRegions.some((r) => boundsContain(r.bounds, bounds))
    if (fullyContained) {
      get().updateRegionAccess(bounds)
      return true
    }

    // Check overlap percentage
    const overlapPercentage = calculateOverlapPercentage(
      bounds,
      loadedRegions.map((r) => r.bounds)
    )

    // If >80% overlap, consider it loaded (fetch cost not worth it)
    if (overlapPercentage > OVERLAP_THRESHOLD) {
      logger.info('Store', `Region ${(overlapPercentage * 100).toFixed(0)}% loaded, skipping fetch`)
      get().updateRegionAccess(bounds)
      return true
    }

    return false
  },

  // Region tracking: Mark region as loaded with LRU metadata
  markRegionAsLoaded: (bounds, markerIds) => {
    const { loadedRegions } = get()

    const newRegion = {
      bounds,
      markerIds: new Set(markerIds),
      loadedAt: Date.now(),
      lastAccessedAt: Date.now(),
      accessCount: 1,
    }

    // Check if new region is already fully contained by existing region
    const alreadyCovered = loadedRegions.some((r) => boundsContain(r.bounds, bounds))
    if (alreadyCovered) {
      logger.info('Store', '⏩ New region already covered by existing region, skipping add')
      return
    }

    // Filter out regions that are fully contained by the new region (consolidation)
    const regionsToKeep = loadedRegions.filter((existingRegion) => {
      const isContained = boundsContain(bounds, existingRegion.bounds)

      if (isContained) {
        logger.info(
          'Store',
          `🗑️ Removing redundant region (contained by new region): ${existingRegion.markerIds.size} markers`
        )
      }

      return !isContained
    })

    const updatedRegions = [...regionsToKeep, newRegion]

    set({ loadedRegions: updatedRegions })

    logger.info('Store', `Marked region as loaded. Total regions: ${updatedRegions.length}`)

    // Check if eviction needed
    get().evictOldRegionsIfNeeded()
  },

  // Region tracking: Update access timestamp (for LRU)
  updateRegionAccess: (bounds) => {
    const { loadedRegions } = get()

    const region = loadedRegions.find((r) => boundsEqual(r.bounds, bounds))
    if (!region) {
      return
    }

    region.lastAccessedAt = Date.now()
    region.accessCount++

    set({ loadedRegions: [...loadedRegions] })
  },

  // Region tracking: LRU eviction when memory limits exceeded
  evictOldRegionsIfNeeded: () => {
    const { loadedRegions, markerData, tree } = get()

    const totalMarkers = tree.all().length
    const totalRegions = loadedRegions.length

    // Check limits
    const needsEviction =
      totalRegions > REGION_CACHE_CONFIG.MAX_REGIONS ||
      totalMarkers > REGION_CACHE_CONFIG.MAX_MARKERS

    if (!needsEviction) {
      return
    }

    logger.info('Store', `Eviction check: ${totalRegions} regions, ${totalMarkers} markers`)

    // Sort by last accessed (LRU)
    const sortedRegions = [...loadedRegions].sort((a, b) => a.lastAccessedAt - b.lastAccessedAt)

    // Find regions that can be evicted (not accessed recently)
    const now = Date.now()
    const evictableRegions = sortedRegions.filter(
      (r) => now - r.lastAccessedAt > REGION_CACHE_CONFIG.MIN_ACCESS_INTERVAL
    )

    if (evictableRegions.length === 0) {
      logger.warn('Store', 'No evictable regions found (all recently accessed)')
      return
    }

    // Evict oldest region
    const toEvict = evictableRegions[0]

    logger.info(
      'Store',
      `Evicting region with ${toEvict.markerIds.size} markers (last accessed ${((now - toEvict.lastAccessedAt) / 1000).toFixed(0)}s ago)`
    )

    // Build reference count for markers across all remaining regions
    const remainingRegions = loadedRegions.filter((r) => r !== toEvict)
    const markerRefCount = new Map<string, number>()

    for (const region of remainingRegions) {
      for (const markerId of region.markerIds) {
        markerRefCount.set(markerId, (markerRefCount.get(markerId) || 0) + 1)
      }
    }

    // Remove markers from tree and data storage (with reference counting)
    const newMarkerData = new Map(markerData)
    const markersToRemove: string[] = []
    let sharedMarkerCount = 0

    for (const markerId of toEvict.markerIds) {
      const marker = newMarkerData.get(markerId)
      if (marker) {
        // Check if this marker is also in other regions
        if (markerRefCount.has(markerId)) {
          // Marker is shared, DON'T remove from tree/data
          sharedMarkerCount++
          logger.debug(
            'Store',
            `Keeping shared marker ${markerId} (used by ${markerRefCount.get(markerId)} other regions)`
          )
        } else {
          // Marker is only in evicted region, safe to remove
          markersToRemove.push(markerId)
          newMarkerData.delete(markerId)
        }
      }
    }

    // Remove from tree
    markersToRemove.forEach((markerId) => {
      const marker = markerData.get(markerId)
      if (marker) {
        const node = markerToRBushNode(marker)
        removeTreeNode(tree, node)
      }
    })

    // Remove region from list
    const newRegions = loadedRegions.filter((r) => r !== toEvict)

    set({
      loadedRegions: newRegions,
      markerData: newMarkerData,
    })

    logger.info(
      'Store',
      `Evicted ${markersToRemove.length} exclusive markers, kept ${sharedMarkerCount} shared markers. New totals: ${newRegions.length} regions, ${tree.all().length} markers`
    )
  },

  // Prefetching: Detect pan direction for predictive loading
  detectPanDirection: () => {
    const { currentBounds, lastViewportCenter } = get()
    if (!currentBounds || !lastViewportCenter) {
      // First time, just save center
      if (currentBounds) {
        set({ lastViewportCenter: getBoundsCenter(currentBounds) })
      }
      return
    }

    const currentCenter = getBoundsCenter(currentBounds)

    // Calculate pan vector
    const latDiff = currentCenter.lat - lastViewportCenter.lat
    const lngDiff = currentCenter.lng - lastViewportCenter.lng

    // Only detect significant movement (>10% of viewport)
    const latRange = currentBounds.ne.lat - currentBounds.sw.lat
    const lngRange = boundsLngDiff(currentBounds.sw.lng, currentBounds.ne.lng)

    if (
      Math.abs(latDiff) > latRange * PREFETCH_TRIGGER ||
      Math.abs(lngDiff) > lngRange * PREFETCH_TRIGGER
    ) {
      // Normalize direction
      const magnitude = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff)
      if (magnitude > 0) {
        set({
          panDirection: {
            lat: latDiff / magnitude,
            lng: lngDiff / magnitude,
          },
          lastViewportCenter: currentCenter,
        })
        return
      }
    }

    set({ lastViewportCenter: currentCenter })
  },
})
