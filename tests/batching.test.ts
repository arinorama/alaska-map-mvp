// Tests for batch processing logic

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { BatchProcessor } from '../src/utils/batching'
import type { Marker } from '../src/types/marker'

describe('BatchProcessor', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const createMockMarker = (id: string): Marker => ({
    id,
    lat: 64.2,
    lng: -149.5,
    species: 'Test Species',
    createdBy: 'test@example.com',
    createdAt: Date.now(),
  })

  it('should batch updates within interval', () => {
    const processor = new BatchProcessor(100)
    const flushCallback = vi.fn()
    processor.onFlush(flushCallback)

    const marker1 = createMockMarker('1')
    const marker2 = createMockMarker('2')

    processor.add(marker1)
    processor.add(marker2)

    // Should not flush immediately
    expect(flushCallback).not.toHaveBeenCalled()

    // Fast-forward time
    vi.advanceTimersByTime(100)

    // Should have flushed
    expect(flushCallback).toHaveBeenCalledOnce()
    expect(flushCallback).toHaveBeenCalledWith([marker1, marker2])
  })

  it('should handle multiple flush cycles', () => {
    const processor = new BatchProcessor(50)
    const flushCallback = vi.fn()
    processor.onFlush(flushCallback)

    // First batch
    processor.add(createMockMarker('1'))
    vi.advanceTimersByTime(50)
    expect(flushCallback).toHaveBeenCalledOnce()

    // Second batch
    processor.add(createMockMarker('2'))
    vi.advanceTimersByTime(50)
    expect(flushCallback).toHaveBeenCalledTimes(2)
  })

  it('should clear queue on flush', () => {
    const processor = new BatchProcessor()
    processor.add(createMockMarker('1'))
    expect(processor.getQueueSize()).toBe(1)

    processor.flush()
    expect(processor.getQueueSize()).toBe(0)
  })

  it('should handle manual flush', () => {
    const processor = new BatchProcessor(1000)
    const flushCallback = vi.fn()
    processor.onFlush(flushCallback)

    processor.add(createMockMarker('1'))
    processor.flush()

    expect(flushCallback).toHaveBeenCalledOnce()
    expect(processor.getQueueSize()).toBe(0)
  })

  it('should cleanup on destroy', () => {
    const processor = new BatchProcessor()
    const flushCallback = vi.fn()
    processor.onFlush(flushCallback)

    processor.add(createMockMarker('1'))
    processor.destroy()

    expect(flushCallback).toHaveBeenCalledOnce()
    expect(processor.getQueueSize()).toBe(0)
  })
})

