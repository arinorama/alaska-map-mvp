// Hook for subscribing to real-time marker updates via gRPC streaming

import { useEffect, useRef } from 'react'
import { streamMarkerUpdates } from '@/grpc/client'
import { useMarkerStore } from '@/stores'
import { BatchProcessor } from '@/utils/batching'
import { logger } from '@/utils/logger'

export function useMarkerStream(enabled = true) {
  const updateMarkersBatch = useMarkerStore((state) => state.updateMarkersBatch)
  const batchProcessorRef = useRef<BatchProcessor | null>(null)
  const streamAbortControllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!enabled) {
      return
    }

    // Create batch processor
    const batchProcessor = new BatchProcessor()
    batchProcessor.onFlush((markers) => {
      logger.debug('Stream', `Flushing ${markers.length} marker updates`)
      updateMarkersBatch(markers)
    })
    batchProcessorRef.current = batchProcessor

    // Create abort controller for cleanup
    const abortController = new AbortController()
    streamAbortControllerRef.current = abortController

    // Start streaming
    const startStream = async () => {
      try {
        logger.info('Stream', 'Starting marker update stream')

        for await (const marker of streamMarkerUpdates()) {
          if (abortController.signal.aborted) {
            break
          }

          batchProcessor.add(marker)
        }
      } catch (error) {
        if (!abortController.signal.aborted) {
          logger.error('Stream', 'Stream error', error)
        }
      }
    }

    void startStream()

    // Cleanup
    return () => {
      logger.info('Stream', 'Stopping marker update stream')
      abortController.abort()

      if (batchProcessorRef.current) {
        batchProcessorRef.current.destroy()
        batchProcessorRef.current = null
      }
    }
  }, [enabled, updateMarkersBatch])

  return {
    isStreaming: enabled,
    queueSize: batchProcessorRef.current?.getQueueSize() ?? 0,
  }
}
