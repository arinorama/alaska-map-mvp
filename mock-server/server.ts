//Mock gRPC server for development
//Provides HTTP endpoints and WebSocket streaming for marker updates

import express from 'express'
import cors from 'cors'
import { WebSocketServer } from 'ws'
import { mockData } from './mockData'
import { createStreamSimulator } from './streamSimulator'

const app = express()
const PORT = 8080

// Middleware
app.use(cors())
app.use(express.json())

//GET /markers - Fetch markers within bounds
//Query params: sw_lat, sw_lng, ne_lat, ne_lng
app.get('/markers', (req, res) => {
  const { sw_lat, sw_lng, ne_lat, ne_lng } = req.query

  if (!sw_lat || !sw_lng || !ne_lat || !ne_lng) {
    return res.status(400).json({ error: 'Missing bounds parameters' })
  }

  const swLat = parseFloat(sw_lat as string)
  const swLng = parseFloat(sw_lng as string)
  const neLat = parseFloat(ne_lat as string)
  const neLng = parseFloat(ne_lng as string)

  // Filter markers within bounds
  const filteredMarkers = mockData.markers.filter((marker) => {
    return marker.lat >= swLat && marker.lat <= neLat && marker.lng >= swLng && marker.lng <= neLng
  })

  console.log(`[Mock Server] GET /markers - Returning ${filteredMarkers.length} markers`)

  res.json({ markers: filteredMarkers })
})

/**
 * POST /markers - Add a new marker
 */
app.post('/markers', (req, res) => {
  const { lat, lng, species, notes, createdBy } = req.body

  if (!lat || !lng || !species || !createdBy) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  const newMarker = {
    id: `marker-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
    lat,
    lng,
    species,
    createdBy,
    createdAt: Date.now(),
    notes: notes || '',
  }

  mockData.markers.push(newMarker)
  console.log('[Mock Server] POST /markers - Created:', newMarker.id)

  res.status(201).json(newMarker)
})

//PUT /markers/:id - Update a marker
app.put('/markers/:id', (req, res) => {
  const { id } = req.params
  const { lat, lng, species, notes } = req.body

  const index = mockData.markers.findIndex((m) => m.id === id)

  if (index === -1) {
    return res.status(404).json({ error: 'Marker not found' })
  }

  const updated = {
    ...mockData.markers[index],
    lat: lat ?? mockData.markers[index].lat,
    lng: lng ?? mockData.markers[index].lng,
    species: species ?? mockData.markers[index].species,
    notes: notes ?? mockData.markers[index].notes,
  }

  mockData.markers[index] = updated
  console.log('[Mock Server] PUT /markers/:id - Updated:', id)

  res.json(updated)
})

//DELETE /markers/:id - Delete a marker
app.delete('/markers/:id', (req, res) => {
  const { id } = req.params

  const index = mockData.markers.findIndex((m) => m.id === id)

  if (index === -1) {
    return res.status(404).json({ error: 'Marker not found' })
  }

  mockData.markers.splice(index, 1)
  console.log('[Mock Server] DELETE /markers/:id - Deleted:', id)

  res.status(204).send()
})

// Start HTTP server
const server = app.listen(PORT, () => {
  console.log(`[Mock Server] HTTP server running on http://localhost:${PORT}`)
  console.log(`[Mock Server] Initial marker count: ${mockData.markers.length}`)
})

// WebSocket server for streaming updates
const wss = new WebSocketServer({ server, path: '/stream' })

wss.on('connection', (ws) => {
  console.log('[Mock Server] WebSocket client connected')

  const simulator = createStreamSimulator(mockData, (marker) => {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(marker))
    }
  })

  simulator.start()

  ws.on('close', () => {
    console.log('[Mock Server] WebSocket client disconnected')
    simulator.stop()
  })

  ws.on('error', (error) => {
    console.error('[Mock Server] WebSocket error:', error)
  })
})

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[Mock Server] Shutting down...')
  server.close(() => {
    console.log('[Mock Server] Server closed')
    process.exit(0)
  })
})
