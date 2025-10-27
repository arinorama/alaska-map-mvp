# Alaska Invasive Species Tracker

High-performance real-time geospatial application for monitoring invasive species. Handles 50,000+ markers seamlessly.

![Alaska Map Overview](./docs/images/overview.png)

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
# 1. Install dependencies
npm install

# 2. Setup gRPC backend (one time)
npm run grpc:install
cd grpc-server && npm run generate

# 3. Seed sample data (optional - 100 markers)
npm run grpc:seed

# 4. Configure environment
cp .env.example .env
# Edit .env and add:
#   - VITE_GOOGLE_MAPS_API_KEY (required)
#   - VITE_GOOGLE_OAUTH_CLIENT_ID (optional)
#   - VITE_BACKEND_MODE=grpc
#   - VITE_GRPC_ENDPOINT=http://localhost:50051

# 5. Run in two terminals
npm run grpc:server  # Terminal 1 - Start gRPC backend
npm run dev          # Terminal 2 - Start React frontend
```

Production-ready Connect-RPC server with HTTP/2, streaming, and spatial queries.

### Alternative Backend Modes (Development Only)

For faster iteration without backend setup:

**In-Memory Mock (Fastest)**

```bash
# .env: VITE_BACKEND_MODE=memory-mock
npm run dev  # Single terminal, data in browser memory
```

**WebSocket Mock Server (More Realistic)**

```bash
# .env: VITE_BACKEND_MODE=ws-server
npm run mock:server  # Terminal 1
npm run dev          # Terminal 2
```

## Documentation

Detailed diagrams and architecture documentation:

- [Architecture Overview](./docs/architecture.md) - System design, layers, and optimization strategies
- [Data Flow](./docs/data-flow.md) - Data flow diagrams, region tracking, and LRU eviction
- [Component Hierarchy](./docs/component-hierarchy.md) - React component structure and responsibilities
- [gRPC Server Setup](./docs/grpc-server-setup.md) - Backend setup guide, API reference, and troubleshooting

## Technology Stack

### Frontend

| Category         | Technology                  |
| ---------------- | --------------------------- |
| Framework        | React 18.3 + TypeScript 5.x |
| Build Tool       | Vite 5.x                    |
| State Management | Zustand 5.x                 |
| Spatial Index    | RBush 4.x (R-tree)          |
| Maps             | @vis.gl/react-google-maps   |
| Authentication   | @react-oauth/google         |
| RPC Client       | @connectrpc/connect-web     |
| Testing          | Vitest 3.x                  |

### Backend (gRPC Server)

| Category        | Technology             |
| --------------- | ---------------------- |
| Runtime         | Node.js + TypeScript   |
| RPC Framework   | Connect-RPC (gRPC-web) |
| Protocol        | HTTP/2                 |
| Storage         | JSON file-based        |
| Code Generation | Buf + Protobuf         |

## Zoom Behaviors

| Zoom Level | Visualization | Description               |
| ---------- | ------------- | ------------------------- |
| ≤ 6        | **Heatmap**   | Density visualization     |
| 7-9        | **Cluster**   | Grouped markers           |
| 10-12      | **Marker**    | Individual markers        |
| ≥ 13       | **Editable**  | Draggable (auth required) |

## Screenshots

### Multi-Scale Visualization

<table>
  <tr>
    <td width="50%">
      <img src="./docs/images/heatmap-view.png" alt="Heatmap View (Zoom ≤6)"/>
      <p align="center"><b>Heatmap View</b> (Zoom ≤6)<br/>Density visualization for large-scale overview</p>
    </td>
    <td width="50%">
      <img src="./docs/images/cluster-view.png" alt="Cluster View (Zoom 7-9)"/>
      <p align="center"><b>Cluster View</b> (Zoom 7-9)<br/>Grouped markers for regional analysis</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/images/marker-view.png" alt="Marker View (Zoom 10-12)"/>
      <p align="center"><b>Marker View</b> (Zoom 10-12)<br/>Individual markers for detailed inspection</p>
    </td>
    <td width="50%">
      <img src="./docs/images/editable-view.png" alt="Editable View (Zoom ≥13)"/>
      <p align="center"><b>Editable View</b> (Zoom ≥13)<br/>Draggable markers with edit capabilities</p>
    </td>
  </tr>
</table>

### Features

<table>
  <tr>
    <td width="100%">
      <img src="./docs/images/sidebar.png" alt="Sidebar with Marker List"/>
      <p align="center"><b>Sidebar with Marker List</b><br/>Virtualized list displaying visible markers in viewport</p>
    </td>
  </tr>
</table>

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

#### How Region Tracking Works

Region tracking optimizes API calls by remembering which geographic areas have already been fetched:

```mermaid
sequenceDiagram
    participant U as User
    participant H as Hook (useViewportMarkers)
    participant RT as Region Tracker (MarkerStore)
    participant RB as RBush
    participant API as Backend

    U->>H: Pan to Anchorage
    H->>RT: isRegionLoaded(bounds)?
    RT-->>H: false (first time)

    H->>API: getMarkersInBounds()
    API-->>H: [1500 markers]
    H->>RB: tree.insert(markers)
    H->>RT: markRegionAsLoaded(bounds)

    Note over RT: Region bounds stored!

    U->>H: Pan slightly (still Anchorage)
    H->>RT: isRegionLoaded(bounds)?
    RT-->>H: true (85% overlap!)

    Note over H: Skip API call - use cached data

    H->>RB: tree.search(bounds)
    RB-->>H: [markers in viewport]
    H->>U: Render (instant!)
```

**Key Benefits:**

- **Eliminates redundant API calls**: If 80%+ of viewport already loaded, skip fetch
- **Instant rendering**: Cached regions render immediately from local RBush tree
- **Automatic memory management**: LRU eviction removes old regions when limits exceeded
- **3x reduction in API calls**: Typical user session makes ~20 fetches instead of ~60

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

grpc-server/            # Backend server (Connect-RPC)
├── src/
│   ├── services/       # gRPC service implementations
│   ├── storage/        # JSON file storage
│   └── data/           # markers.json (persisted data)
└── scripts/            # Seed scripts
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
