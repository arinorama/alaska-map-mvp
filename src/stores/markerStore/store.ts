import RBush from 'rbush'
import { create } from 'zustand'
import { useShallow } from 'zustand/react/shallow'
import { useMemo } from 'react'
import { createMarkerActions } from './actions'
import type { MarkerStore } from './types'
import type { RBushNode } from '@/types/spatial'
import type { Marker } from '@/types/marker'

// Marker store
export const useMarkerStore = create<MarkerStore>((set, get, api) => ({
  // Spatial index
  tree: new RBush<RBushNode>(),

  // Data storage
  markerData: new Map<string, Marker>(),

  // Visible state
  visibleMarkerIds: [],
  currentBounds: null,
  previousMarkerId: null,
  previousViewport: null,

  // Region tracking
  loadedRegions: [],
  lastViewportCenter: null,
  panDirection: null,

  // Actions
  ...createMarkerActions(set, get, api),
}))

// Selector hooks - maintains backward compatibility by fetching from markerData
export const useVisibleMarkers = (): Marker[] => {
  const visibleMarkerIds = useMarkerStore(useShallow((state) => state.visibleMarkerIds))
  const markerData = useMarkerStore((state) => state.markerData)

  return useMemo(
    () =>
      visibleMarkerIds.map((id) => markerData.get(id)).filter((m): m is Marker => m !== undefined),
    [visibleMarkerIds, markerData]
  )
}
