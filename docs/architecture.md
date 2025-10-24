# Architecture Overview

This document describes the overall architecture of the Alaska Invasive Species Tracker application.

## System Architecture

```mermaid
graph TB
    subgraph "Frontend (React)"
        UI[React Components]
        Store[Zustand Store]
        RBush[RBush Spatial Index]
        RegionTracker[Region Tracker]
    end

    subgraph "Data Layer"
        Client[Client Abstraction]
        Memory[Memory Mock]
        WS[WebSocket Client]
        gRPC[gRPC-Web Client]
    end

    subgraph "External Services"
        GMaps[Google Maps API]
        OAuth[Google OAuth]
        MockServer[Mock WS Server]
        Backend[Connect-RPC Backend]
    end

    UI --> Store
    Store --> RBush
    Store --> RegionTracker
    Store --> Client

    Client --> Memory
    Client --> WS
    Client --> gRPC

    WS --> MockServer
    gRPC --> Backend

    UI --> GMaps
    UI --> OAuth

    style "Frontend (React)" fill:#e1f5ff
    style "Data Layer" fill:#fff4e1
    style "External Services" fill:#f0f0f0
```

## Layers

### 1. Presentation Layer (UI)

React components build the user interface:

- **MapView**: Map and layer management
- **Sidebar**: Marker list and filtering
- **Topbar**: Navigation and user profile
- **Modals**: Marker editing and dialogs

### 2. State Management Layer

Centralized state management with Zustand:

- **markerStore**: Marker data and spatial index (tree-data separation architecture)
  - `tree`: RBush spatial index with minimal nodes (coordinates + ID only)
  - `markerData`: Map<id, Marker> for full marker data (single source of truth)
  - `visibleMarkerIds`: Array of IDs for current viewport
- **authStore**: Authentication state
- **uiStore**: UI state (selected marker, sidebar, etc.)

### 3. Data Layer

Data flow and communication with multi-modal backend support:

#### Client Abstraction

Three backend modes selected via environment variable:

- **Memory Mock**: In-memory data, no server needed (fastest for dev)
- **WebSocket Client**: HTTP REST + WebSocket streaming (realistic testing)
- **gRPC-Web Client**: Production Connect-RPC with HTTP/2 (full implementation)

#### Region Tracking

Intelligent incremental data loading system:

- Tracks up to 10 loaded geographic regions
- Maintains up to 10,000 markers in memory
- Uses overlap detection (OVERLAP_THRESHOLD = 80%) to avoid redundant API calls
- Fully contained viewports use local RBush tree (no network call)
- LRU eviction removes stale regions when limits exceeded

**Tree-Data Separation Architecture:**

- RBush nodes contain only spatial data (lat, lng, id) - ~60 bytes per node
- Full marker data stored separately in Map<id, Marker> - ~240 bytes per marker
- 5x smaller spatial index compared to storing full objects
- Non-spatial updates (notes, photos, metadata) don't trigger tree rebuilds
- Viewport queries return IDs, then lookup full data from Map

**Implementation**: `src/stores/markerStore/actions.ts`

#### Prefetch Strategy

Predictive background loading for smooth panning:

- Detects pan direction when user moves >PREFETCH_TRIGGER (10%) of viewport
- Calculates adjacent region in pan direction
- Prefetches silently in background (no loading indicators)
- Ignored if region already loaded or prefetch fails

**Implementation**: `src/hooks/useViewportMarkers.ts` (`prefetchAdjacentRegions` function)

#### Viewport Restore

Seamless return to previous context after marker details:

- Saves previous marker ID and viewport (center + zoom) before navigation
- Restores exact viewport when user returns from detail view
- Prevents disorienting viewport jumps
- Implemented in markerStore actions

**State Fields**:

- `previousMarkerId`: Last selected marker ID
- `previousViewport`: Last viewport state (center, zoom)

### 4. External Services

Third-party services:

- **Google Maps**: Map visualization
- **Google OAuth**: Authentication
- **gRPC Backend**: Real-time data source

## Data Flow

```mermaid
sequenceDiagram
    participant U as User
    participant UI as React UI
    participant S as Store
    participant G as gRPC
    participant B as Backend

    U->>UI: Map opens
    UI->>G: GetMarkersInBounds(viewport)
    G->>B: RPC Request
    B-->>G: MarkerList
    G-->>S: Add to store
    S->>S: Update RBush index
    S-->>UI: Return visible markers
    UI-->>U: Display on map

    Note over G,B: Streaming Updates
    B--)G: StreamMarkerUpdates()
    G--)S: Batch updates (100ms)
    S-->>UI: Auto re-render
```

## Key Decisions

### Why RBush with Tree-Data Separation?

- O(log n) spatial query performance
- Optimized for 50K+ markers with minimal memory footprint
- Viewport-based filtering (~2ms for 1000 markers)
- 80% smaller tree compared to storing full marker objects
- Non-spatial updates don't require tree operations
- Future-proof: Add any fields to Marker without affecting spatial index

### Why Zustand?

- Simpler API than Redux
- TypeScript support
- Selector-based optimization

### Why gRPC?

- Type-safe protocol
- Streaming support
- Efficient binary format

### Why Region-Based Tracking with Tree-Data Separation?

Single-layer caching strategy optimized for spatial data with efficient memory usage:

**Region Tracking with Spatial Awareness**

- Reuses data for overlapping viewports (OVERLAP_THRESHOLD = 80% detection)
- Incremental loading (append, not replace)
- Maintains broader context (10 regions, 10K markers)
- 80% overlap threshold balances freshness vs efficiency
- LRU eviction when limits exceeded
- RBush spatial queries are fast enough (~2ms for 1000 markers)

**Tree-Data Separation Benefits**

- Minimal spatial index: Only coordinates + ID (~60 bytes per node)
- Full data stored separately: Map<id, Marker> as single source of truth
- 80% memory reduction in tree size (3MB → 600KB for 10K markers)
- Smart updates: Only rebuild tree for coordinate changes
- Scalable: Add photos, videos, any metadata without affecting tree
- Fast non-spatial updates: Changing notes/metadata doesn't touch tree

This architecture avoids memory overhead while maintaining excellent performance through spatial indexing and smart data organization.

### Why Region Tracking?

- **Memory Efficiency**: Load only what's needed, evict what's not
- **Reduced API Calls**: 80% overlap detection prevents redundant fetches
- **Incremental Loading**: New regions append to existing data (no replace)
- **Spatial Awareness**: Nearby viewports reuse existing data
- **Bounded Memory**: Hard limits (10 regions, 10K markers) prevent unbounded growth

### Why Prefetching?

- **UX Improvement**: Data ready before user pans there
- **Seamless Panning**: No loading delays when moving map
- **Smart Prediction**: Only prefetch in detected pan direction
- **Silent Failure**: Prefetch errors don't affect main UI
- **Movement Threshold**: 10% viewport size prevents over-fetching on small adjustments

### Why 80% Overlap Threshold (OVERLAP_THRESHOLD)?

Balance between data freshness and network efficiency:

- **< 80% overlap**: New data justifies API call cost
- **≥ 80% overlap**: Local data sufficient, skip fetch
- Prevents "edge case" fetches when mostly loaded
- User unlikely to notice missing 20% at viewport edges
- Reduces server load significantly in typical pan/zoom patterns
- Configurable via `OVERLAP_THRESHOLD` constant in `src/utils/constants.ts`
