import type { UIStore, UIActions } from './types'
import type { StateCreator } from 'zustand'

// UI actions
export const createUIActions: StateCreator<UIStore, [], [], UIActions> = (set) => ({
  // Set the currently selected marker ID
  setSelectedMarkerId: (id) => {
    set({ selectedMarkerId: id })
  },

  // Set loading state
  setLoading: (loading) => {
    set({ isLoading: loading })
  },

  // Set error message
  setError: (error) => {
    set({ error })
  },

  // Clear error message
  clearError: () => {
    set({ error: null })
  },

  // Toggle marker visibility
  setShowMarkers: (show) => {
    set({ showMarkers: show })
  },

  // Set heatmap opacity
  setHeatmapOpacity: (opacity) => {
    set({ heatmapOpacity: Math.max(0, Math.min(100, opacity)) })
  },
})
