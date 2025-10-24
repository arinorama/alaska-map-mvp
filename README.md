# Alaska Invasive Species Tracker

High-performance real-time geospatial application for monitoring invasive species. Handles 50,000+ markers seamlessly.

## Features

- **Multi-Scale Visualization**: Auto-switching modes based on zoom (heatmap → cluster → marker → editable)
- **High Performance**: 50K+ markers support with RBush spatial indexing
- **Tree-Data Separation**: 80% smaller spatial index (coordinates + ID only), full data in separate Map
- **Real-Time Updates**: gRPC-web streaming with 100ms batching and optimistic updates
- **Smart Region Loading**: Intelligent viewport tracking with 80% overlap detection and incremental loading
- **Region-Based Caching**: Spatial-aware region tracking (10 regions, 10K markers) with LRU eviction
- **Predictive Prefetching**: Detects pan direction and preloads adjacent regions in background
- **Viewport Restore**: Seamless return to previous context after viewing marker details
- **Secure Authentication**: Google OAuth 2.0
- **Editable Markers**: Drag-and-drop location updates with real-time sync

## How It Works

The application uses a region-based tracking system for optimal performance:

```mermaid
flowchart TD
    Start[User Moves Map] --> GetBounds[Calculate Viewport Bounds]
    GetBounds --> CheckRegion{Region Loaded?}

    CheckRegion -->|Fully Contained| UseTree[Query Local RBush Tree]
    CheckRegion -->|80%+ Overlap| UseTree
    CheckRegion -->|< 80% Overlap| FetchAPI[Fetch from API]

    FetchAPI --> AddBatch[Add to Existing Tree]
    AddBatch --> MarkRegion[Mark Region as Loaded]

    UseTree --> Render[Render Markers]
    MarkRegion --> Render

    Render --> DetectPan{Pan Direction<br/>Detected?}
    DetectPan -->|Yes| Prefetch[Prefetch Adjacent Region]
    DetectPan -->|No| CheckLimits

    Prefetch --> CheckLimits{Limits Exceeded?}
    CheckLimits -->|Yes| Evict[LRU Eviction]
    CheckLimits -->|No| Done[Done]
    Evict --> Done

    style UseTree fill:#c8e6c9
    style Prefetch fill:#fff4e1
    style Evict fill:#ffe1e1
```

**Key Benefits:**

- Most viewport changes served from local RBush tree (no API call)
- Incremental data loading (append, not replace)
- Predictive prefetching improves perceived performance
- Automatic memory management via LRU eviction

## Quick Start

```bash
# Install dependencies
npm install

# Copy and configure environment file
cp .env.example .env
# Edit .env and add your Google Maps API Key and OAuth Client ID

# Start the app (uses in-memory mock by default)
npm run dev
```

### Backend Modes

Choose your backend with a single environment variable:

**Option 1: In-Memory Mock (Default - Fastest)**

```bash
# .env
VITE_BACKEND_MODE=memory-mock

# Run
npm run dev  # Single terminal needed
```

No server required. Data lives in browser memory. Perfect for quick development.

**Option 2: WebSocket + HTTP Server Mock (More Realistic)**

```bash
# .env
VITE_BACKEND_MODE=ws-server

# Run in two terminals
npm run mock:server  # Terminal 1 - Start mock server
npm run dev         # Terminal 2 - Start React app
```

Real HTTP requests and WebSocket streaming. Better simulates production behavior.

**Option 3: Real gRPC Backend (Full Implementation)**

```bash
# .env
VITE_BACKEND_MODE=grpc
VITE_GRPC_ENDPOINT=http://localhost:50051

# Run in two terminals
cd grpc-server && npm run dev  # Terminal 1 - Start gRPC server
npm run dev                     # Terminal 2 - Start React app
```

Production-ready Connect-RPC server with HTTP/2, streaming, and spatial queries. Seeds with 100 markers by default. See `grpc-server/README.md` for setup.

## Documentation

Detailed diagrams and architecture documentation:

- [Architecture Overview](./docs/architecture.md)
- [Data Flow](./docs/data-flow.md)
- [Component Hierarchy](./docs/component-hierarchy.md)

## Technology Stack

| Category         | Technology                  |
| ---------------- | --------------------------- |
| Frontend         | React 18.3 + TypeScript 5.x |
| Build Tool       | Vite 5.x                    |
| State Management | Zustand 5.x                 |
| Spatial Index    | RBush 4.x (R-tree)          |
| Maps             | @vis.gl/react-google-maps   |
| Authentication   | @react-oauth/google         |
| RPC              | @connectrpc/connect-web     |
| Testing          | Vitest 3.x                  |

## Zoom Behaviors

| Zoom Level | Visualization | Description               |
| ---------- | ------------- | ------------------------- |
| ≤ 6        | **Heatmap**   | Density visualization     |
| 7-9        | **Cluster**   | Grouped markers           |
| 10-12      | **Marker**    | Individual markers        |
| ≥ 13       | **Editable**  | Draggable (auth required) |

## Development

```bash
# Run tests
npm test

# Test with UI
npm run test:ui

# Lint
npm run lint

# Production build
npm run build
```

## gRPC Backend Setup

The project includes a fully functional gRPC backend server:

```bash
# 1. Setup backend (one time)
cd grpc-server
npm install
npm run generate  # Generate TypeScript types from proto

# 2. Seed with sample data (optional)
npm run seed

# 3. Start backend server
npm run dev  # Runs on http://localhost:50051

# 4. Configure frontend (in project root)
# Update .env file:
VITE_BACKEND_MODE=grpc
VITE_GRPC_ENDPOINT=http://localhost:50051

# 5. Start frontend
npm run dev
```

The backend uses Connect-RPC for type-safe gRPC-web communication. See `grpc-server/README.md` for details.

## Performance Optimizations

### Spatial Indexing with Tree-Data Separation

- **RBush Spatial Index**: O(log n) search performance for viewport queries
- **Minimal Nodes**: Tree stores only coordinates + ID (~60 bytes/node) - 5x smaller than full objects
- **Separate Data Storage**: Full marker data in Map<id, Marker> as single source of truth
- **Smart Updates**: Coordinate changes update tree, metadata changes skip tree rebuild
- **Adaptive Updates**: Incremental inserts for <200 markers, bulk rebuild for ≥200 markers
- **Viewport Rendering**: Query tree for IDs, lookup full data from Map

### Region-Based Caching

- **Region Tracking**: Incremental region loading, tracks up to 10 regions with 10K total markers
- **Overlap Detection**: OVERLAP_THRESHOLD (80%) prevents redundant API calls
- **Reference Counting**: Shared markers preserved during eviction across overlapping regions
- **LRU Eviction**: Automatically removes regions not accessed for 1+ minute when limits exceeded
- **Tree-Data Separation**: 80% memory reduction in tree (3MB → 600KB for 10K markers)
- **Fast Queries**: Viewport queries ~2ms for 1000 markers

### Smart Data Loading

- **Incremental Loading**: New regions append to existing data instead of replacing
- **Predictive Prefetching**: Detects pan direction (>PREFETCH_TRIGGER = 10% viewport movement), preloads adjacent regions
- **Background Fetching**: Prefetch happens silently without blocking UI or showing loading states
- **Region Containment**: Fully contained viewports skip API calls entirely
- **Viewport Restore**: Saves and restores previous viewport state when navigating back from marker details

### Real-Time Updates

- **Batch Processing**: Streaming updates batched every 100ms to reduce re-renders
- **Optimistic Updates**: UI updates immediately, rollback on API failure
- **Network Retry**: Automatic retry (up to 3x) with exponential backoff

### Rendering Optimization

- **React.memo**: All map layers memoized to prevent unnecessary re-renders
- **Selective Updates**: Only affected layers re-render on state changes
- **Change Detection**: Marker array identity checks prevent re-renders when data unchanged

## Project Structure

```
src/
├── components/          # React components
│   ├── atoms/          # Basic UI components
│   ├── molecules/      # Composite UI components
│   └── features/       # Feature components
│       ├── map/        # Map and layers
│       └── layout/     # Layout components
├── stores/             # Zustand stores
│   ├── markerStore/    # Marker state (with RBush)
│   ├── authStore/      # Authentication
│   └── uiStore/        # UI state
├── hooks/              # Custom React hooks
├── grpc/               # gRPC client and proto
├── utils/              # Utility functions
└── types/              # TypeScript types
```

## Configuration

Core settings in `src/utils/constants.ts`:

```typescript
// Streaming and batching
BATCH_INTERVAL = 100 // Batch interval (ms)
RBUSH_REBUILD_THRESHOLD = 200 // Threshold: incremental vs bulk rebuild

// Region tracking
REGION_CACHE_CONFIG = {
  MAX_REGIONS: 10, // Max tracked regions
  MAX_MARKERS: 10000, // Max markers in memory
  MIN_ACCESS_INTERVAL: 60000, // 1 min for LRU eviction
}

// Smart loading thresholds
OVERLAP_THRESHOLD = 0.8 // 80% overlap to skip fetch
PREFETCH_TRIGGER = 0.1 // 10% viewport movement to prefetch

// Network retry
RETRY_CONFIG = {
  MAX_RETRIES: 3,
  INITIAL_DELAY: 100, // ms
  MAX_DELAY: 5000, // ms
  BACKOFF_FACTOR: 2,
}
```

## License

MIT License

---

**Built for Alaska environmental monitoring efforts**
