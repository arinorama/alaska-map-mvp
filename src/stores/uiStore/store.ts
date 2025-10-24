import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createUIActions } from './actions'
import type { UIStore } from './types'

// UI store with persist middleware for user preferences
export const useUIStore = create<UIStore>()(
  persist(
    (set, get, api) => ({
      // Initial state
      selectedMarkerId: null,
      isLoading: false,
      error: null,
      showMarkers: true, // Default: show markers
      heatmapOpacity: 65, // Default: 65% opacity

      // Actions
      ...createUIActions(set, get, api),
    }),
    {
      name: 'alaska-map-ui-settings', // localStorage key
      partialize: (state) => ({
        // Only persist user preferences (not transient state)
        showMarkers: state.showMarkers,
        heatmapOpacity: state.heatmapOpacity,
      }),
    }
  )
)

// Selector hooks
export const useSelectedMarkerId = () => useUIStore((state) => state.selectedMarkerId)
export const useIsLoading = () => useUIStore((state) => state.isLoading)
export const useError = () => useUIStore((state) => state.error)
