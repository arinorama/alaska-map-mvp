/**
 * Tests for spatial utilities and RBush integration
 */

import { describe, it, expect } from 'vitest'
import RBush from 'rbush'
import {
  markerToRBushNode,
  markersToRBushNodes,
  boundsToBBox,
  getViewportKey,
  isMarkerInBounds,
} from '../src/utils/spatial'
import type { Marker, Bounds } from '../src/types/marker'
import type { RBushNode } from '../src/types/spatial'

describe('Spatial Utilities', () => {
  const createMockMarker = (id: string, lat: number, lng: number): Marker => ({
    id,
    lat,
    lng,
    species: 'Test Species',
    createdBy: 'test@example.com',
    createdAt: Date.now(),
  })

  describe('markerToRBushNode', () => {
    it('should convert marker to RBush node format', () => {
      const marker = createMockMarker('1', 64.2, -149.5)
      const node = markerToRBushNode(marker)

      expect(node).toEqual({
        minX: -149.5,
        minY: 64.2,
        maxX: -149.5,
        maxY: 64.2,
        id: '1',
        marker,
      })
    })
  })

  describe('getViewportKey', () => {
    it('should generate consistent cache key', () => {
      const bounds: Bounds = {
        sw: { lat: 64.1, lng: -149.6 },
        ne: { lat: 64.3, lng: -149.4 },
      }

      const key = getViewportKey(bounds)
      expect(key).toBe('64.100:-149.600:64.300:-149.400')
    })

    it('should quantize coordinates to 3 decimals', () => {
      const bounds: Bounds = {
        sw: { lat: 64.12345, lng: -149.67890 },
        ne: { lat: 64.34567, lng: -149.45678 },
      }

      const key = getViewportKey(bounds)
      expect(key).toBe('64.123:-149.679:64.346:-149.457')
    })
  })

  describe('isMarkerInBounds', () => {
    const bounds: Bounds = {
      sw: { lat: 64.0, lng: -150.0 },
      ne: { lat: 65.0, lng: -149.0 },
    }

    it('should return true for marker within bounds', () => {
      const marker = createMockMarker('1', 64.5, -149.5)
      expect(isMarkerInBounds(marker, bounds)).toBe(true)
    })

    it('should return false for marker outside bounds', () => {
      const marker = createMockMarker('1', 66.0, -149.5)
      expect(isMarkerInBounds(marker, bounds)).toBe(false)
    })

    it('should return true for marker on boundary', () => {
      const marker = createMockMarker('1', 64.0, -150.0)
      expect(isMarkerInBounds(marker, bounds)).toBe(true)
    })
  })

  describe('RBush Integration', () => {
    it('should perform spatial search correctly', () => {
      const markers = [
        createMockMarker('1', 64.2, -149.5),
        createMockMarker('2', 64.3, -149.4),
        createMockMarker('3', 65.0, -148.0), // Outside search area
      ]

      const tree = new RBush<RBushNode>()
      const nodes = markersToRBushNodes(markers)
      tree.load(nodes)

      const searchBounds = boundsToBBox({
        sw: { lat: 64.0, lng: -150.0 },
        ne: { lat: 64.5, lng: -149.0 },
      })

      const results = tree.search(searchBounds)
      expect(results).toHaveLength(2)
      expect(results.map((r) => r.id)).toEqual(['1', '2'])
    })

    it('should handle bulk loading efficiently', () => {
      const markers = Array.from({ length: 1000 }, (_, i) =>
        createMockMarker(`${i}`, 64 + Math.random(), -150 + Math.random())
      )

      const tree = new RBush<RBushNode>()
      const nodes = markersToRBushNodes(markers)
      
      const startTime = performance.now()
      tree.load(nodes)
      const loadTime = performance.now() - startTime

      expect(tree.all()).toHaveLength(1000)
      expect(loadTime).toBeLessThan(100) // Should be fast
    })
  })
})

