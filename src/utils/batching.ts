import type { Marker } from '@/types/marker'
import { BATCH_INTERVAL } from '@/utils/constants'

/**
 * BatchProcessor collects streaming marker updates and flushes them
 * periodically to reduce re-render frequency and improve performance.
 *
 * Best Practice: Batch updates every 100ms instead of updating on every
 * individual marker change from the gRPC stream.
 */
export class BatchProcessor {
  private queue: Marker[] = []
  private timer: NodeJS.Timeout | null = null
  private flushCallback: ((markers: Marker[]) => void) | null = null

  constructor(private interval: number = BATCH_INTERVAL) {}

  /**
   * Add a marker to the batch queue
   * Starts the flush timer if not already running
   */
  add(marker: Marker): void {
    this.queue.push(marker)

    if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.interval)
    }
  }

  // Add multiple markers at once
  addBatch(markers: Marker[]): void {
    this.queue.push(...markers)

    if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.interval)
    }
  }

  /**
   * Flush the current queue to the callback
   * Called automatically by the timer or manually
   */
  flush(): void {
    if (this.queue.length > 0 && this.flushCallback) {
      const batch = this.queue.splice(0, this.queue.length)
      this.flushCallback(batch)
    }

    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }

  // Set the callback function to be called on flush
  onFlush(callback: (markers: Marker[]) => void): void {
    this.flushCallback = callback
  }

  // Get the current queue size
  getQueueSize(): number {
    return this.queue.length
  }

  // Clear the queue and cancel any pending flush
  clear(): void {
    this.queue = []
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }

  // Cleanup: flush remaining items and clear timer
  destroy(): void {
    this.flush()
    this.clear()
  }
}
