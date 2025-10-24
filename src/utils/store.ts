//Store-specific utility functions
//Centralizes common store operations, particularly viewport management

import RBush from 'rbush'
import type { Bounds, Marker } from '@/types/marker'
import type { RBushNode } from '@/types/spatial'
import { logger } from '@/utils/logger'
import { boundsToBBox, isMarkerInBounds } from '@/utils/spatial'

//Refresh viewport after marker changes
//This consolidates the repeated logic across add/update/delete operations
//Fetches marker data from markerData Map using IDs from spatial query

export function refreshViewport(
  tree: RBush<RBushNode>,
  markerData: Map<string, Marker>,
  currentBounds: Bounds | null,
  set: (state: { visibleMarkerIds: string[]; currentBounds: Bounds }) => void
): void {
  logger.debug('Store', 'Refresh viewport called', currentBounds)

  if (!currentBounds) {
    logger.debug('Store', 'No current bounds, skipping refresh')
    return
  }

  // Recalculate visible marker IDs from RBush
  const bbox = boundsToBBox(currentBounds)
  const nodes = tree.search(bbox)

  // Filter results for dateline wrap cases by checking actual marker data
  const visibleMarkerIds = nodes
    .map((node) => node.id)
    .filter((id) => {
      const marker = markerData.get(id)
      return marker && isMarkerInBounds(marker, currentBounds)
    })

  logger.debug(
    'Store',
    'Found markers in viewport',
    visibleMarkerIds.map((id) => {
      const m = markerData.get(id)
      return m ? { id: m.id, lat: m.lat, lng: m.lng } : { id }
    })
  )

  // Update store state
  set({ visibleMarkerIds, currentBounds })
  logger.debug('Store', `Store state updated with ${visibleMarkerIds.length} markers`)
}

//Update RBush tree node for a marker
//Removes old node and inserts new one
export function updateTreeNode(
  tree: RBush<RBushNode>,
  newNode: RBushNode,
  oldNode: RBushNode
): void {
  logger.debug('Store', `Removing old node and inserting new node for marker: ${oldNode.id}`)
  logger.debug('Store', 'Old position', { lat: oldNode.minY, lng: oldNode.minX })
  logger.debug('Store', 'New position', { lat: newNode.minY, lng: newNode.minX })

  tree.remove(oldNode, (a, b) => a.id === b.id)
  tree.insert(newNode)

  logger.debug('Store', 'Tree updated successfully')
}

//Remove a node from RBush tree
export function removeTreeNode(tree: RBush<RBushNode>, node: RBushNode): void {
  tree.remove(node, (a, b) => a.id === b.id)
}
