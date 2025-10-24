import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useMarkerStore } from '@/stores/markerStore'
import type { Marker } from '@/types/marker'
import { RBUSH_REBUILD_THRESHOLD } from '@/utils/constants'

// Mock the gRPC client
vi.mock('@/grpc/client', () => ({
  addMarker: vi.fn(),
  updateMarker: vi.fn(),
  deleteMarker: vi.fn(),
}))

describe('RBush Batch Update Optimization', () => {
  beforeEach(() => {
    // Reset the store before each test
    useMarkerStore.getState().clearAll()
  })

  const createMockMarker = (id: string, lat: number, lng: number): Marker => ({
    id,
    lat,
    lng,
    species: 'Test Species',
    notes: 'Test notes',
    createdAt: new Date().toISOString(),
    createdBy: 'test@example.com',
  })

  it('should use incremental updates for small batches (< 200)', () => {
    const store = useMarkerStore.getState()
    
    // Add initial markers
    const initialMarkers = Array.from({ length: 100 }, (_, i) =>
      createMockMarker(`marker-${i}`, 64 + i * 0.01, -149 + i * 0.01)
    )
    store.setMarkers(initialMarkers)
    
    const treeBefore = store.tree
    
    // Update with small batch (< 200)
    const updates = Array.from({ length: 50 }, (_, i) =>
      createMockMarker(`new-marker-${i}`, 65 + i * 0.01, -150 + i * 0.01)
    )
    
    store.updateMarkersBatch(updates)
    
    // Tree instance should remain the same (incremental update)
    const treeAfter = store.tree
    expect(treeAfter).toBe(treeBefore)
    
    // All markers should be in the tree
    expect(store.markerIndex.size).toBe(150)
  })

  it('should rebuild tree for large batches (>= 200)', () => {
    const store = useMarkerStore.getState()
    
    // Add initial markers
    const initialMarkers = Array.from({ length: 100 }, (_, i) =>
      createMockMarker(`marker-${i}`, 64 + i * 0.01, -149 + i * 0.01)
    )
    store.setMarkers(initialMarkers)
    
    const treeBefore = store.tree
    
    // Update with large batch (>= 200)
    const updates = Array.from({ length: RBUSH_REBUILD_THRESHOLD }, (_, i) =>
      createMockMarker(`new-marker-${i}`, 65 + i * 0.01, -150 + i * 0.01)
    )
    
    store.updateMarkersBatch(updates)
    
    // Tree instance should be different (rebuilt)
    const treeAfter = store.tree
    expect(treeAfter).not.toBe(treeBefore)
    
    // All markers should be in the tree
    expect(store.markerIndex.size).toBe(100 + RBUSH_REBUILD_THRESHOLD)
  })

  it('should correctly merge updates with existing markers in large batch', () => {
    const store = useMarkerStore.getState()
    
    // Add initial markers
    const initialMarkers = Array.from({ length: 300 }, (_, i) =>
      createMockMarker(`marker-${i}`, 64 + i * 0.01, -149 + i * 0.01)
    )
    store.setMarkers(initialMarkers)
    
    // Update some existing markers and add new ones
    const updates = Array.from({ length: 250 }, (_, i) => {
      if (i < 100) {
        // Update existing marker
        return createMockMarker(`marker-${i}`, 64 + i * 0.01, -148 + i * 0.01)
      } else {
        // Add new marker
        return createMockMarker(`new-marker-${i}`, 65 + i * 0.01, -150 + i * 0.01)
      }
    })
    
    store.updateMarkersBatch(updates)
    
    // Should have 300 original + 150 new = 450 markers
    expect(store.markerIndex.size).toBe(450)
    
    // Check that existing marker was updated
    const updatedMarker = store.getMarkerById('marker-0')
    expect(updatedMarker).toBeDefined()
    expect(updatedMarker?.lng).toBe(-148)
  })

  it('should handle empty batch gracefully', () => {
    const store = useMarkerStore.getState()
    
    const initialMarkers = Array.from({ length: 10 }, (_, i) =>
      createMockMarker(`marker-${i}`, 64 + i * 0.01, -149 + i * 0.01)
    )
    store.setMarkers(initialMarkers)
    
    const sizeBefore = store.markerIndex.size
    
    store.updateMarkersBatch([])
    
    // Should not change anything
    expect(store.markerIndex.size).toBe(sizeBefore)
  })

  it('should maintain spatial index integrity after rebuild', () => {
    const store = useMarkerStore.getState()
    
    // Add markers
    const initialMarkers = Array.from({ length: 100 }, (_, i) =>
      createMockMarker(`marker-${i}`, 64 + i * 0.01, -149 + i * 0.01)
    )
    store.setMarkers(initialMarkers)
    
    // Large batch update
    const updates = Array.from({ length: 250 }, (_, i) =>
      createMockMarker(`new-marker-${i}`, 65 + i * 0.01, -150 + i * 0.01)
    )
    store.updateMarkersBatch(updates)
    
    // Test spatial query
    const bounds = {
      north: 65.5,
      south: 65.0,
      east: -149.5,
      west: -150.5,
    }
    
    store.updateViewport(bounds)
    
    // Should find markers in the viewport
    expect(store.visibleMarkers.length).toBeGreaterThan(0)
    
    // All visible markers should be within bounds
    store.visibleMarkers.forEach((marker) => {
      expect(marker.lat).toBeGreaterThanOrEqual(bounds.south)
      expect(marker.lat).toBeLessThanOrEqual(bounds.north)
      expect(marker.lng).toBeGreaterThanOrEqual(bounds.west)
      expect(marker.lng).toBeLessThanOrEqual(bounds.east)
    })
  })

  it('should use correct threshold value', () => {
    // Verify the threshold is set correctly
    expect(RBUSH_REBUILD_THRESHOLD).toBe(200)
  })
})

