// UI store state
export interface UIState {
  selectedMarkerId: string | null
  isLoading: boolean
  error: string | null
  showMarkers: boolean // Toggle for showing/hiding markers on map
  heatmapOpacity: number // Heatmap opacity (0-100)
}

// UI store actions
export interface UIActions {
  setSelectedMarkerId: (id: string | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  clearError: () => void
  setShowMarkers: (show: boolean) => void
  setHeatmapOpacity: (opacity: number) => void
}

export type UIStore = UIState & UIActions
