# gRPC Server Setup Guide

This guide explains how to use the real gRPC server for Alaska Map MVP.

## Overview

The gRPC server is a standalone Node.js application that provides:

- **Real gRPC streaming** using Connect-RPC
- **JSON file-based persistence** for marker data (100 markers by default)
- **Server-streaming RPC** for real-time marker updates
- **Full CRUD operations** (Create, Read, Update, Delete)
- **Spatial queries** with bounding box filtering

## Architecture

```
grpc-server/
├── src/
│   ├── server.ts              # Main server entry point
│   ├── services/
│   │   └── markerService.ts   # gRPC service implementation
│   ├── storage/
│   │   └── jsonStore.ts       # JSON storage layer
│   ├── data/
│   │   └── markers.json       # Data file (100 markers)
│   └── gen/                   # Generated proto types
├── scripts/
│   └── seedData.ts            # Data generation script
├── package.json
├── tsconfig.json
└── buf.gen.yaml
```

## Quick Start

### 1. Install Dependencies

The gRPC server has its own dependencies:

```bash
npm run grpc:install
```

Or manually:

```bash
cd grpc-server
npm install
```

### 2. Start the gRPC Server

```bash
npm run grpc:server
```

The server will start on `http://localhost:50051`

### 3. Start Frontend in gRPC Mode

Create a `.env.local` file in the root:

```env
VITE_BACKEND_MODE=grpc
VITE_GRPC_ENDPOINT=http://localhost:50051
```

Then start the frontend:

```bash
npm run dev
```

## Backend Modes

The frontend supports three backend modes:

| Mode          | Description                | Use Case                         |
| ------------- | -------------------------- | -------------------------------- |
| `memory-mock` | In-memory mock data        | Default, fastest for development |
| `ws-server`   | Express + WebSocket server | Testing REST + WebSocket         |
| `grpc`        | Real gRPC server           | **Production-like setup**        |

Switch modes by setting `VITE_BACKEND_MODE` in `.env.local`

## gRPC Server Features

### 1. GetMarkersInBounds (Unary RPC)

Fetch markers within geographic bounds:

```typescript
const markers = await client.getMarkersInBounds({
  swLat: 60.0,
  swLng: -150.0,
  neLat: 65.0,
  neLng: -140.0,
})
```

### 2. StreamMarkerUpdates (Server-Streaming RPC)

Real-time marker updates via gRPC streaming:

```typescript
for await (const marker of client.streamMarkerUpdates({})) {
  console.log('New marker update:', marker)
}
```

This is **true gRPC server-streaming** - not WebSocket or polling!

### 3. AddMarker (Unary RPC)

Create a new marker:

```typescript
const marker = await client.addMarker({
  lat: 64.5,
  lng: -149.5,
  species: 'Reed Canarygrass',
  createdBy: 'user@example.com',
  notes: 'Sample observation',
})
```

### 4. UpdateMarker (Unary RPC)

Update an existing marker:

```typescript
await client.updateMarker({
  id: 'marker-123',
  lat: 64.6,
  lng: -149.4,
  // ... other fields
})
```

### 5. DeleteMarker (Unary RPC)

Delete a marker:

```typescript
await client.deleteMarker({ id: 'marker-123' })
```

## Data Persistence

- All marker data is stored in `grpc-server/src/data/markers.json`
- Data persists across server restarts
- Initial dataset contains 100 randomly generated markers across Alaska
- Includes 7 different invasive species types
- Random geographic distribution across Alaska
- Automatic save on every create/update/delete operation

### Reseed Data

To regenerate the initial 100 markers:

```bash
npm run grpc:seed
```

Or from the grpc-server directory:

```bash
cd grpc-server
npm run seed
```

## Technical Details

### Connect-RPC vs Native gRPC

We use **Connect-RPC** instead of `@grpc/grpc-js` because:

✅ **Modern & Type-Safe**: Full TypeScript support with proto-generated types  
✅ **Web-Compatible**: Works with gRPC-Web in browsers (no proxy needed)  
✅ **Developer-Friendly**: Async generators for streaming instead of low-level callbacks  
✅ **Production-Ready**: Used by Buf, Cloudflare, and many companies  
✅ **Same Protocol**: Uses standard gRPC wire format (HTTP/2 + Protocol Buffers)

### Server-Streaming Pattern

The async generator pattern used for streaming is **Connect-RPC's official approach**:

```typescript
// Server-side (grpc-server/src/services/markerService.ts)
async *streamMarkerUpdates() {
  const queue = []

  store.onUpdate((marker) => {
    queue.push(marker)
  })

  while (true) {
    if (queue.length > 0) {
      yield queue.shift()!
    } else {
      await waitForNext()
    }
  }
}
```

```typescript
// Client-side (src/grpc/grpcClient.ts)
async *streamMarkerUpdates() {
  for await (const marker of client.streamMarkerUpdates({})) {
    yield marker
  }
}
```

This is **real gRPC streaming**, not a mock or workaround!

## Development Workflow

### Two Terminal Setup

**Terminal 1 - Backend:**

```bash
npm run grpc:server
```

**Terminal 2 - Frontend:**

```bash
# Create .env.local with VITE_BACKEND_MODE=grpc
npm run dev
```

### Verify Connection

1. Open browser console
2. Look for: `[gRPC] Using real gRPC client (Connect-RPC)`
3. Check server logs for: `[gRPC] GetMarkersInBounds: Client connected`

## Troubleshooting

### Port Already in Use

If port 50051 is taken:

```bash
# Find process using port
netstat -ano | findstr :50051

# Kill process (Windows)
taskkill /PID <pid> /F
```

### Frontend Not Connecting

1. Check `.env.local` has correct `VITE_BACKEND_MODE=grpc`
2. Verify server is running on port 50051
3. Check browser console for connection errors
4. Ensure CORS is enabled (already configured in server)

### Data Not Persisting

- Check `grpc-server/src/data/markers.json` exists
- Verify server has write permissions to the data directory
- Check server logs for save errors

## Production Considerations

For production deployment:

1. **Use a real database** (PostgreSQL, MongoDB) instead of JSON file
2. **Add authentication** for write operations (AddMarker, UpdateMarker, DeleteMarker)
3. **Configure CORS** properly (restrict origins)
4. **Add rate limiting** to prevent abuse
5. **Use HTTPS/TLS** for encrypted gRPC connections
6. **Add monitoring** (logs, metrics, health checks)
7. **Deploy with Docker** for consistency

## API Reference

See `src/grpc/proto/markers.proto` for the complete gRPC service definition.

## Contributing

When modifying the proto file:

1. Update `src/grpc/proto/markers.proto`
2. Regenerate types:

   ```bash
   cd grpc-server
   npm run generate

   # Then copy to frontend
   cd ..
   Copy-Item -Path "grpc-server\src\gen\*" -Destination "src\grpc\gen\" -Force
   ```

3. Update service implementations in both frontend and backend

## Resources

- [Connect-RPC Documentation](https://connectrpc.com/)
- [Protocol Buffers Guide](https://protobuf.dev/)
- [gRPC Concepts](https://grpc.io/docs/what-is-grpc/core-concepts/)
