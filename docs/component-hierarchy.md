# Component Hierarchy

This document describes the React component hierarchy and responsibilities.

## Component Tree

```mermaid
graph TD
    App[App.tsx]

    App --> Provider1[GoogleOAuthProvider]
    Provider1 --> Provider2[APIProvider]
    Provider2 --> Layout[Layout Structure]

    Layout --> Topbar[Topbar]
    Layout --> MapView[MapView]
    Layout --> Sidebar[Sidebar]
    Layout --> Modal[MarkerEditModal]

    Topbar --> Logo[Logo]
    Topbar --> UserProfile[UserProfile]
    Topbar --> MenuButton[MenuButton]

    MapView --> Map[Google Map]
    Map --> Layers{Layer Selection}

    Layers -->|zoom <= 6| Heatmap[HeatmapLayer]
    Layers -->|zoom 7-9| Cluster[ClusterLayer]
    Layers -->|zoom 10-12| Marker[MarkerLayer]
    Layers -->|zoom >= 13| Editable[EditableLayer]

    Sidebar --> Search[SearchField]
    Sidebar --> Filter[FilterControls]
    Sidebar --> List[VirtualList]
    List --> Item[ListItem]

    Modal --> Form[FormFields]
    Modal --> Actions[Action Buttons]

    style App fill:#e1f5ff
    style MapView fill:#fff4e1
    style Layers fill:#f0f0f0
```

## Atomic Design Pattern

The application follows Atomic Design principles:

```mermaid
graph LR
    A[Atoms] --> M[Molecules]
    M --> O[Organisms]
    O --> F[Features]

    style A fill:#e1f5ff
    style M fill:#c8e6c9
    style O fill:#fff4e1
    style F fill:#ffe1e1
```

### Atoms (Basic Components)

Smallest, reusable UI components:

```
components/atoms/
├── Avatar.tsx          # User avatar
├── Button.tsx          # Button component
├── Container.tsx       # Layout container
├── ContextMenu.tsx     # Right-click menu
├── EmptyState.tsx      # Empty state placeholder
├── ErrorOverlay.tsx    # Error display
├── InfoBanner.tsx      # Information banner
├── LoadingOverlay.tsx  # Loading indicator
├── StatusBadge.tsx     # Status indicator
├── Text.tsx            # Typography component
└── ZoomIndicator.tsx   # Zoom level indicator
```

### Molecules (Composite Components)

Combinations of atoms:

```
components/molecules/
├── FormField.tsx       # Label + Input + Error
├── SelectField.tsx     # Label + Select + Error
├── DialogWrapper.tsx   # Dialog container
├── ListItem.tsx        # List element
├── LoginButton.tsx     # OAuth login button
└── UserProfile.tsx     # Avatar + Name + Menu
```

### Features (Feature Components)

Complex, feature-specific components:

```
components/features/
├── layout/
│   ├── Topbar.tsx      # Main navigation bar
│   └── Sidebar.tsx     # Marker list sidebar
└── map/
    ├── MapView.tsx     # Main map component
    ├── MarkerEditModal.tsx  # Marker editing
    └── layers/
        ├── HeatmapLayer.tsx
        ├── ClusterLayer.tsx
        ├── MarkerLayer.tsx
        └── EditableLayer.tsx
```

## Component Details

### MapView Component

```mermaid
flowchart TD
    MapView[MapView] --> Init[useMap Hook]
    Init --> State[Local State]
    State --> Zoom[Zoom Level]
    State --> Center[Center Position]

    MapView --> Store[Zustand Stores]
    Store --> MS[markerStore]
    Store --> US[uiStore]
    Store --> AS[authStore]

    MapView --> Hooks[Custom Hooks]
    Hooks --> VPM[useViewportMarkers]
    Hooks --> MS2[useMarkerStream]

    MapView --> Render{Render Layer}

    VPM --> Render
    Zoom --> Render
    MS --> Render

    Render -->|<= 6| HL[HeatmapLayer]
    Render -->|7-9| CL[ClusterLayer]
    Render -->|10-12| ML[MarkerLayer]
    Render -->|>= 13| EL[EditableLayer]

    style MapView fill:#e1f5ff
```

### Layer Components

Each layer has its own responsibility:

```mermaid
classDiagram
    class HeatmapLayer {
        +markers: Marker[]
        +map: google.maps.Map
        -heatmap: HeatmapVisualization
        +render() void
    }

    class ClusterLayer {
        +markers: Marker[]
        +map: google.maps.Map
        -clusterer: MarkerClusterer
        +onClusterClick() void
    }

    class MarkerLayer {
        +markers: Marker[]
        +map: google.maps.Map
        -markers: AdvancedMarker[]
        +onClick(id) void
    }

    class EditableLayer {
        +markers: Marker[]
        +map: google.maps.Map
        +isAuthenticated: boolean
        -markers: AdvancedMarker[]
        +onDragEnd(id, coords) void
    }

    HeatmapLayer --|> Layer
    ClusterLayer --|> Layer
    MarkerLayer --|> Layer
    EditableLayer --|> Layer
```

### Sidebar Component

```mermaid
sequenceDiagram
    participant U as User
    participant S as Sidebar
    participant VL as VirtualList
    participant Store as markerStore

    U->>S: Open sidebar
    S->>Store: Subscribe to visibleMarkers
    Store-->>S: Marker list
    S->>S: Apply filter/search
    S->>VL: Filtered list

    Note over VL: Only visible<br/>items rendered

    VL-->>U: Display list

    U->>VL: Click item
    VL->>Store: setSelectedMarkerId
    Store-->>S: Update UI
```

## State Management

```mermaid
graph TD
    subgraph "Zustand Stores"
        MS[markerStore]
        AS[authStore]
        US[uiStore]
    end

    subgraph "Components"
        C1[MapView]
        C2[Sidebar]
        C3[Topbar]
        C4[EditableLayer]
    end

    MS --> C1
    MS --> C2
    MS --> C4

    AS --> C1
    AS --> C3
    AS --> C4

    US --> C1
    US --> C2
    US --> C3

    C1 -.->|dispatch| MS
    C4 -.->|dispatch| MS
    C3 -.->|dispatch| AS
    C2 -.->|dispatch| US

    style MS fill:#e1f5ff
    style AS fill:#fff4e1
    style US fill:#c8e6c9
```

## Hooks System

Custom hooks separate business logic from components:

```mermaid
graph LR
    subgraph "Custom Hooks"
        UAT[useAuth]
        UMS[useMarkerStream]
        UVM[useViewportMarkers]
    end

    subgraph "Components"
        App[App.tsx]
        MapView[MapView]
        Topbar[Topbar]
    end

    subgraph "Stores"
        AS[authStore]
        MS[markerStore]
    end

    UAT --> AS
    UMS --> MS
    UVM --> MS

    App --> UAT
    MapView --> UVM
    MapView --> UMS
    Topbar --> UAT

    style "Custom Hooks" fill:#e1f5ff
    style "Stores" fill:#fff4e1
```

### useAuth Hook

```typescript
// Manages authentication logic
const useAuth = () => {
  const { user, setUser, clearUser } = useAuthStore()

  const login = useGoogleLogin({ ... })
  const logout = () => {
    clearUser()
    // Clear tokens
  }

  return { user, login, logout, isAuthenticated }
}
```

### useMarkerStream Hook

```typescript
// Manages gRPC streaming connection
const useMarkerStream = (enabled: boolean) => {
  useEffect(() => {
    if (!enabled) return

    const stream = grpcClient.streamMarkerUpdates()
    const batcher = createBatcher(100) // 100ms

    stream.on('data', (marker) => {
      batcher.add(marker)
    })

    batcher.on('flush', (markers) => {
      markerStore.batchUpdate(markers)
    })

    return () => stream.close()
  }, [enabled])
}
```

### useViewportMarkers Hook

```typescript
// Manages viewport markers with region loading and prefetching
const useViewportMarkers = (bounds: Bounds) => {
  const updateViewport = useMarkerStore((state) => state.updateViewport)
  // Hook internally fetches full markers from markerData Map
  const visibleMarkers = useVisibleMarkers()

  // Flow:
  // 1. Check if region is loaded, fetch if needed
  // 2. Query RBush tree for visible marker IDs
  // 3. Lookup full marker data from markerData Map
  // 4. Detect pan direction and prefetch adjacent regions
  // 5. Return complete marker objects

  return { visibleMarkers, isFetching, fetchError }
}
```

## Event Flow

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant H as Hook
    participant S as Store
    participant A as Action
    participant E as External API

    U->>C: User Interaction
    C->>H: Call Hook Function
    H->>S: Get State
    H->>A: Dispatch Action
    A->>E: API Call
    E-->>A: Response
    A->>S: Update Store
    S-->>C: Trigger Re-render
    C-->>U: UI Update
```

## Performance Tips

### Memoization

```typescript
// Component memoization
export const MarkerLayer = memo(({ markers, map }) => {
  // ...
}, (prev, next) => {
  // Custom comparison
  return prev.markers === next.markers
})

// Value memoization
const sortedMarkers = useMemo(() => {
  return markers.sort(...)
}, [markers])
```

### Selector Optimization

```typescript
// ❌ Bad - Re-renders on every state change
const store = useMarkerStore()

// ✅ Good - Only re-renders when visibleMarkers changes
const visibleMarkers = useMarkerStore((state) => state.visibleMarkers)

// ✅ Better - With shallow compare
const visibleMarkers = useMarkerStore(useShallow((state) => state.visibleMarkers))
```

### Virtual List

```typescript
// Large lists with react-window
<FixedSizeList
  height={600}
  itemCount={markers.length}
  itemSize={60}
>
  {({ index, style }) => (
    <div style={style}>
      <MarkerItem marker={markers[index]} />
    </div>
  )}
</FixedSizeList>
```
