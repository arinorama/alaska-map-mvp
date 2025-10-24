/**
 * Main gRPC server entry point
 * Uses Connect-RPC with HTTP/2 for true gRPC streaming
 */

import { connectNodeAdapter } from '@connectrpc/connect-node'
import { createServer } from 'http'
import type { IncomingMessage, ServerResponse } from 'http'
import { store } from './storage/jsonStore.js'
import { createMarkerRouter } from './services/markerService.js'
import { logger } from './utils/logger.js'

const PORT = 50051
const HOST = '0.0.0.0'

// CORS middleware
function corsMiddleware(req: IncomingMessage, res: ServerResponse, next: () => void) {
  // Set CORS headers - allow all Connect-RPC headers
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Connect-Protocol-Version, Connect-Timeout-Ms, Connect-Accept-Encoding, Connect-Content-Encoding, X-User-Agent, X-Grpc-Web'
  )
  res.setHeader(
    'Access-Control-Expose-Headers',
    'Connect-Protocol-Version, Connect-Content-Encoding'
  )
  res.setHeader('Access-Control-Max-Age', '7200')

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  next()
}

async function main() {
  logger.info('Server', 'Starting Alaska Map gRPC Server...')

  // Load data from JSON file
  logger.info('Server', 'Loading marker data...')
  await store.load()
  logger.info('Server', `Loaded ${store.getMarkerCount()} markers`)

  // Create routes function for Connect adapter
  const routes = (router: any) => {
    createMarkerRouter(router)
  }

  logger.info('Server', 'Registered MarkerService')

  // Create Connect adapter handler
  const connectHandler = connectNodeAdapter({ routes })

  // Create HTTP server with CORS middleware
  const server = createServer((req, res) => {
    corsMiddleware(req, res, () => {
      connectHandler(req, res)
    })
  })

  // Start listening
  server.listen(PORT, HOST, () => {
    console.log(`\n${'='.repeat(60)}`)
    console.log('🚀 Alaska Map gRPC Server is running!')
    console.log(`${'='.repeat(60)}`)
    console.log(`   Protocol: gRPC-Web + HTTP/2`)
    console.log(`   Address:  http://${HOST}:${PORT}`)
    console.log(`   Markers:  ${store.getMarkerCount()} loaded`)
    console.log(`${'='.repeat(60)}\n`)
  })

  // Handle server errors
  server.on('error', (error) => {
    logger.error('Server', 'Server error', error)
    process.exit(1)
  })

  // Graceful shutdown
  const shutdown = async () => {
    logger.info('Server', '\nShutting down gracefully...')

    server.close(async () => {
      logger.info('Server', 'HTTP server closed')

      // Save any pending data
      try {
        await store.save()
        logger.info('Server', 'Data saved')
      } catch (error) {
        logger.error('Server', 'Error saving data', error)
      }

      logger.info('Server', 'Shutdown complete')
      process.exit(0)
    })

    // Force exit after 10 seconds
    setTimeout(() => {
      logger.error('Server', 'Forced shutdown after timeout')
      process.exit(1)
    }, 10000)
  }

  process.on('SIGTERM', shutdown)
  process.on('SIGINT', shutdown)

  // Log unhandled errors
  process.on('uncaughtException', (error) => {
    logger.error('Server', 'Uncaught exception', error)
    shutdown()
  })

  process.on('unhandledRejection', (reason, promise) => {
    logger.error('Server', 'Unhandled rejection', { promise, reason })
    shutdown()
  })
}

// Start the server
main().catch((error) => {
  logger.error('Server', 'Fatal error during startup', error)
  process.exit(1)
})
