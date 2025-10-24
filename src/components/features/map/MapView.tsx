// Main map view component

import AddIcon from '@mui/icons-material/Add'
import { Map, useMap } from '@vis.gl/react-google-maps'
import { useState, useCallback, useEffect, useRef } from 'react'
import type { ContextMenuItem } from '@/components/atoms'
import type { Bounds } from '@/types/marker'
import type { MapMouseEvent } from '@vis.gl/react-google-maps'
import { LoadingOverlay, ErrorOverlay, ZoomIndicator, ContextMenu } from '@/components/atoms'
import ClusterLayer from '@/components/features/map/layers/ClusterLayer'
import EditableLayer from '@/components/features/map/layers/EditableLayer'
import HeatmapLayer from '@/components/features/map/layers/HeatmapLayer'
import MarkerLayer from '@/components/features/map/layers/MarkerLayer'
import { MarkerEditModal } from '@/components/features/map/MarkerEditModal'
import { useViewportMarkers } from '@/hooks/useViewportMarkers'
import { useMarkerStore, useIsAuthenticated, useUIStore } from '@/stores'
import { ALASKA_CENTER, DEFAULT_ZOOM, ZOOM_LEVELS } from '@/utils/constants'

// Zoom level for focusing on a selected marker
const FOCUS_ZOOM_LEVEL = 15

// Map ID required for AdvancedMarkerView
const MAP_ID = import.meta.env.VITE_GOOGLE_MAP_ID || 'DEMO_MAP_ID'

// Debounce delay for bounds updates during pan (ms)
const BOUNDS_UPDATE_DELAY = 150

interface MapContentProps {
  zoom: number
  bounds: Bounds | null
  contextMenuPosition: { x: number; y: number } | null
  closeContextMenu: () => void
  contextMenuItems: ContextMenuItem[]
  showAddModal: boolean
  clickedLatLng: { lat: number; lng: number } | null
  closeAddModal: () => void
}

function MapContent({
  zoom,
  bounds,
  contextMenuPosition,
  closeContextMenu,
  contextMenuItems,
  showAddModal,
  clickedLatLng,
  closeAddModal,
}: MapContentProps) {
  const { isFetching, fetchError } = useViewportMarkers(bounds)

  // Get selected marker and map instance
  const selectedMarkerId = useUIStore((state) => state.selectedMarkerId)
  const previousMarkerId = useMarkerStore((state) => state.previousMarkerId)
  const previousViewport = useMarkerStore((state) => state.previousViewport)
  const setPreviousMarkerId = useMarkerStore((state) => state.setPreviousMarkerId)
  const setPreviousViewport = useMarkerStore((state) => state.setPreviousViewport)
  const getMarkerById = useMarkerStore((state) => state.getMarkerById)
  const map = useMap()

  // Center and zoom to selected marker, and save previous viewport
  useEffect(() => {
    if (selectedMarkerId && map) {
      const marker = getMarkerById(selectedMarkerId)

      if (marker) {
        // Save current viewport before moving (only if this is a new selection)
        if (previousMarkerId !== selectedMarkerId) {
          const currentCenter = map.getCenter()
          const currentZoom = map.getZoom()

          if (currentCenter && currentZoom !== undefined) {
            setPreviousViewport({
              center: { lat: currentCenter.lat(), lng: currentCenter.lng() },
              zoom: currentZoom,
            })
          }
          setPreviousMarkerId(selectedMarkerId)

          // Move to marker
          map.panTo({ lat: marker.lat, lng: marker.lng })

          // Get current zoom to decide if we need to zoom in
          const currentZoomLevel = map.getZoom()
          if (currentZoomLevel !== undefined && currentZoomLevel < FOCUS_ZOOM_LEVEL) {
            map.setZoom(FOCUS_ZOOM_LEVEL)
          }
        }
      }
    } else if (!selectedMarkerId && previousMarkerId && map && previousViewport) {
      // Marker deselected - restore previous viewport
      const viewport = previousViewport

      // Reset state immediately to allow new selections
      setPreviousMarkerId(null)
      setPreviousViewport(null)

      // Restore viewport after state updates
      setTimeout(() => {
        map.panTo(viewport.center)
        map.setZoom(viewport.zoom)
      }, 100)
    }
  }, [
    selectedMarkerId,
    map,
    getMarkerById,
    previousMarkerId,
    previousViewport,
    setPreviousMarkerId,
    setPreviousViewport,
  ])

  // Get marker visibility toggle
  const showMarkers = useUIStore((state) => state.showMarkers)

  // Determine which layer to render based on zoom level and visibility toggle
  const renderLayer = () => {
    // If markers are hidden, don't render any layer
    if (!showMarkers) {
      return null
    }

    if (zoom <= ZOOM_LEVELS.HEATMAP_MAX) {
      return <HeatmapLayer />
    } else if (zoom >= ZOOM_LEVELS.CLUSTER_MIN && zoom <= ZOOM_LEVELS.CLUSTER_MAX) {
      return <ClusterLayer />
    } else if (zoom >= ZOOM_LEVELS.MARKER_MIN && zoom <= ZOOM_LEVELS.MARKER_MAX) {
      return <MarkerLayer />
    } else if (zoom >= ZOOM_LEVELS.EDITABLE_MIN) {
      return <EditableLayer />
    }
    return null
  }

  return (
    <>
      {renderLayer()}

      {/* Loading indicator */}
      {isFetching && <LoadingOverlay message="Loading markers..." />}

      {/* Error message */}
      {fetchError && <ErrorOverlay message={fetchError} />}

      {/* Zoom level indicator (debug) */}
      <ZoomIndicator
        zoom={zoom}
        layer={zoom <= 6 ? 'Heatmap' : zoom <= 9 ? 'Clusters' : zoom <= 12 ? 'Markers' : 'Editable'}
      />

      {/* Context Menu */}
      <ContextMenu
        open={contextMenuPosition !== null}
        position={contextMenuPosition}
        onClose={closeContextMenu}
        items={contextMenuItems}
      />

      {/* Add Marker Modal */}
      {showAddModal && clickedLatLng && (
        <MarkerEditModal
          initialLat={clickedLatLng.lat}
          initialLng={clickedLatLng.lng}
          hideCoordinates={true}
          onClose={closeAddModal}
        />
      )}
    </>
  )
}

export function MapView() {
  const [zoom, setZoom] = useState(DEFAULT_ZOOM)
  const [bounds, setBounds] = useState<Bounds | null>(null)
  const boundsTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Context menu state
  const [contextMenuPosition, setContextMenuPosition] = useState<{ x: number; y: number } | null>(
    null
  )
  const [clickedLatLng, setClickedLatLng] = useState<{ lat: number; lng: number } | null>(null)

  // Add marker modal state
  const [showAddModal, setShowAddModal] = useState(false)

  const isAuthenticated = useIsAuthenticated()

  // Handle camera changes (zoom, pan)
  const handleCameraChanged = useCallback(
    (ev: {
      detail: {
        zoom?: number
        bounds?: { north: number; south: number; east: number; west: number }
      }
    }) => {
      const detail = ev.detail

      // Close context menu on camera change
      setContextMenuPosition(null)

      // Immediate zoom update for responsive layer switching
      if (detail.zoom !== undefined) {
        setZoom(detail.zoom)
      }

      // Debounced bounds update to prevent excessive re-renders during pan
      if (detail.bounds) {
        const bounds = detail.bounds

        // Clear previous timeout
        if (boundsTimeoutRef.current) {
          clearTimeout(boundsTimeoutRef.current)
        }

        // Schedule bounds update
        boundsTimeoutRef.current = setTimeout(() => {
          const newBounds: Bounds = {
            sw: {
              lat: bounds.south,
              lng: bounds.west,
            },
            ne: {
              lat: bounds.north,
              lng: bounds.east,
            },
          }
          setBounds(newBounds)
        }, BOUNDS_UPDATE_DELAY)
      }
    },
    []
  )

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (boundsTimeoutRef.current) {
        clearTimeout(boundsTimeoutRef.current)
      }
    }
  }, [])

  //Handle context menu (right-click)
  const handleContextMenu = useCallback(
    (event: MapMouseEvent) => {
      if (!isAuthenticated) {
        return
      }

      event.stop?.() // Prevent default browser context menu

      // Get lat/lng from the event detail
      const lat = event.detail.latLng?.lat
      const lng = event.detail.latLng?.lng

      if (lat !== undefined && lng !== undefined) {
        setClickedLatLng({ lat, lng })

        // Get the screen position for the menu from the DOM event
        const domEvent = event.domEvent as MouseEvent
        if (domEvent) {
          setContextMenuPosition({ x: domEvent.clientX, y: domEvent.clientY })
        }
      }
    },
    [isAuthenticated]
  )

  // Close context menu
  const closeContextMenu = useCallback(() => {
    setContextMenuPosition(null)
  }, [])

  // Handle Add Marker from context menu
  const handleAddMarkerClick = useCallback(() => {
    setShowAddModal(true)
  }, [])

  // Close add marker modal
  const closeAddModal = useCallback(() => {
    setShowAddModal(false)
    setClickedLatLng(null)
  }, [])

  // Context menu items
  const contextMenuItems: ContextMenuItem[] = [
    {
      label: 'Add Marker',
      onClick: handleAddMarkerClick,
      icon: <AddIcon />,
    },
  ]

  return (
    <div style={{ width: '100%', height: '100vh', position: 'relative' }}>
      <Map
        mapId={MAP_ID}
        defaultCenter={ALASKA_CENTER}
        defaultZoom={DEFAULT_ZOOM}
        gestureHandling="greedy"
        disableDefaultUI={false}
        streetViewControl={false}
        fullscreenControl={false}
        onCameraChanged={handleCameraChanged}
        onContextmenu={handleContextMenu}
        style={{ width: '100%', height: '100%' }}
      >
        <MapContent
          zoom={zoom}
          bounds={bounds}
          contextMenuPosition={contextMenuPosition}
          closeContextMenu={closeContextMenu}
          contextMenuItems={contextMenuItems}
          showAddModal={showAddModal}
          clickedLatLng={clickedLatLng}
          closeAddModal={closeAddModal}
        />
      </Map>
    </div>
  )
}
