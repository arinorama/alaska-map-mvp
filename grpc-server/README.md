# Alaska Map gRPC Server

Production-ready Connect-RPC backend for Alaska invasive species tracking application.

## Features

- **Connect-RPC Implementation**: gRPC-web with HTTP/2 support for browser compatibility
- **Spatial Queries**: Efficient bounding box queries for viewport-based data loading
- **JSON Persistence**: File-based storage with automatic read/write operations
- **Server-Streaming**: Real-time marker updates streamed to clients
- **Type-Safe**: Proto-generated TypeScript types shared with frontend
- **CORS Enabled**: Configured for local development and production deployment

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Generate proto types from schema
npm run generate

# 3. (Optional) Seed with sample data
npm run seed

# 4. Start development server
npm run dev
```

Server runs at `http://localhost:50051`

## Development

### Available Scripts

```bash
# Generate TypeScript types from proto files
npm run generate

# Seed database with sample data
npm run seed

# Start development server with auto-reload
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

### Seeding Data

The seed script generates realistic Alaska invasive species data:

```bash
npm run seed
```

This creates:

- 100 markers across Alaska
- 7 different invasive species types
- Random geographic distribution
- Timestamps and mock user data

## Production

```bash
# Build
npm run build

# Start production server
npm start
```

## API Endpoints

The server implements the following gRPC services (via Connect-RPC):

### Query Operations

**GetMarkersInBounds**

```typescript
// Request: Bounding box coordinates
{
  swLat: number, swLng: number,
  neLat: number, neLng: number
}

// Response: Array of markers within bounds
{ markers: Marker[] }
```

### Mutation Operations

**AddMarker**

```typescript
// Request: Marker data (without id/createdAt)
{
  ;(lat, lng, species, notes, createdBy)
}

// Response: Created marker with generated id
{
  marker: Marker
}
```

**UpdateMarker**

```typescript
// Request: Full marker object
{
  ;(id, lat, lng, species, notes, createdBy, createdAt)
}

// Response: Updated marker
{
  marker: Marker
}
```

**DeleteMarker**

```typescript
// Request: Marker ID
{
  id: string
}

// Response: Empty
{
}
```

### Streaming Operations

**StreamMarkerUpdates**

```typescript
// Request: Empty (opens stream)
{
}

// Response: Server-streaming of marker updates
// Emits marker whenever any change occurs
{
  marker: Marker
}
```

## Configuration

### Server Settings

- **Port**: 50051 (HTTP/2)
- **Host**: localhost (development), configurable for production
- **CORS**: Enabled for `http://localhost:5173` (Vite dev server)

### Data Storage

- **File Path**: `src/data/markers.json`
- **Format**: JSON array of marker objects
- **Persistence**: Automatic save on add/update/delete operations
- **Initialization**: Seeds with sample data if file doesn't exist

### Proto Schema

- **Location**: `../src/grpc/proto/markers.proto` (shared with frontend)
- **Generation**: Uses Buf for TypeScript code generation
- **Services**:
  - `GetMarkersInBounds`: Query markers by geographic bounds
  - `AddMarker`: Create new marker
  - `UpdateMarker`: Update existing marker
  - `DeleteMarker`: Remove marker
  - `StreamMarkerUpdates`: Server-streaming for real-time updates

### Spatial Indexing

The server implements efficient spatial queries:

- Bounding box filtering for viewport queries
- O(n) linear scan (sufficient for 10K-50K markers)
- Future optimization: R-tree indexing for 100K+ markers
