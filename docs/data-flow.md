# Data Flow

This document describes in detail how data flows through the application.

## Initial Load Flow

```mermaid
flowchart TD
    Start([Application Starts]) --> Init[React App Mount]
    Init --> Auth{OAuth Token<br/>Exists?}
    Auth -->|Yes| SetAuth[Update Auth Store]
    Auth -->|No| Guest[Continue as Guest]

    SetAuth --> LoadMap
    Guest --> LoadMap[Load Map]

    LoadMap --> GetBounds[Calculate Viewport Bounds]
    GetBounds --> CheckRegion{Region Loaded?}

    CheckRegion -->|Fully Contained| UseTree[Query Local RBush]
    CheckRegion -->|80%+ Overlap| UseTree
    CheckRegion -->|< 80% Overlap| FetchAPI[API: GetMarkersInBounds]

    FetchAPI --> AddBatch[addMarkersBatch]
    AddBatch --> MarkRegion[markRegionAsLoaded]
    MarkRegion --> UpdateRBush[Insert into RBush Tree]

    UseTree --> Render[Render on Map]
    UpdateRBush --> Render

    Render --> StartStream[Start Streaming Updates]
    StartStream --> End([Ready])

    style Start fill:#e1f5ff
    style End fill:#c8e6c9
    style FetchAPI fill:#fff4e1
    style UseTree fill:#c8e6c9
```

## Streaming Updates

```mermaid
sequenceDiagram
    participant B as Backend
    participant G as gRPC Client
    participant Bat as Batcher
    participant S as Store
    participant RT as Region Tracker
    participant UI as React UI

    Note over B,G: Server-Side Streaming
    B->>G: StreamMarkerUpdates()

    loop Each update
        G->>Bat: Marker update
        Note over Bat: Add to batch
    end

    Note over Bat: 100ms elapsed
    Bat->>Bat: Create batch
    Bat->>S: updateMarkersBatch(updates)

    alt Batch size ≥ 200
        S->>S: Bulk rebuild RBush
        Note over S: tree.load(all markers)
    else Batch size < 200
        S->>S: Incremental updates
        Note over S: tree.insert/remove per marker
    end

    S->>RT: Update affected regions
    Note over RT: Update markerIds for<br/>regions containing updated markers

    S->>UI: State changed

    alt Markers in current viewport
        UI->>UI: Re-render affected layers
        Note over UI: React.memo prevents<br/>unnecessary re-renders
    else Markers outside viewport
        UI->>UI: No re-render
        Note over UI: Markers updated in tree<br/>but not visible
    end
```

## Marker CRUD Operations

```mermaid
flowchart LR
    subgraph "Create"
        C1[User Clicks] --> C2{Zoom >= 13<br/>& Auth?}
        C2 -->|Yes| C3[Open Modal]
        C2 -->|No| C4[Show Error]
        C3 --> C5[Fill Form]
        C5 --> C6[gRPC AddMarker]
        C6 --> C7[Add to Store]
        C7 --> C8[Update RBush]
    end

    subgraph "Update"
        U1[Drag Marker] --> U2[onDragEnd Event]
        U2 --> U3[Get New Coords]
        U3 --> U4[gRPC UpdateMarker]
        U4 --> U5[Update in Store]
        U5 --> U6[Update RBush]
    end

    subgraph "Delete"
        D1[Delete Button] --> D2[Confirm Dialog]
        D2 --> D3[gRPC DeleteMarker]
        D3 --> D4[Remove from Store]
        D4 --> D5[Remove from RBush]
    end

    style Create fill:#e1f5ff
    style Update fill:#fff4e1
    style Delete fill:#ffe1e1
```

## Viewport Change

```mermaid
flowchart TD
    Start[User Moves Map] --> GetBounds[Calculate New Bounds]

    GetBounds --> CheckRegion{Region Loaded?}

    CheckRegion -->|Fully Contained| UseTree[Query Local RBush]
    CheckRegion -->|80%+ Overlap| UseTree
    CheckRegion -->|< 80% Overlap| FetchAPI[Fetch from API]

    FetchAPI --> AddBatch[addMarkersBatch]
    AddBatch --> MarkRegion[markRegionAsLoaded]
    MarkRegion --> Filter[Filter by Viewport<br/>RBush.search]

    UseTree --> Filter

    Filter --> DetectPan[detectPanDirection]
    DetectPan --> CheckPan{Pan Movement<br/>> 10%?}

    CheckPan -->|Yes| Prefetch[Prefetch Adjacent Region]
    CheckPan -->|No| CheckLimits

    Prefetch --> CheckLimits{Limits Exceeded?<br/>10 regions OR<br/>10K markers}
    CheckLimits -->|Yes| Evict[LRU Eviction]
    CheckLimits -->|No| ZoomCheck
    Evict --> ZoomCheck

    ZoomCheck{Zoom Level?}
    ZoomCheck -->|<= 6| Heatmap[Heatmap Layer]
    ZoomCheck -->|7-9| Cluster[Cluster Layer]
    ZoomCheck -->|10-12| Marker[Marker Layer]
    ZoomCheck -->|>= 13| Editable[Editable Layer]

    Heatmap --> Render[Render]
    Cluster --> Render
    Marker --> Render
    Editable --> Render

    style Start fill:#e1f5ff
    style UseTree fill:#c8e6c9
    style Prefetch fill:#fff4e1
    style Evict fill:#ffe1e1
    style Render fill:#c8e6c9
```

## Region Loading Flow

This diagram shows how the region tracking system decides whether to fetch new data:

```mermaid
flowchart TD
    Start[New Viewport Request] --> CheckRegions{Check Loaded Regions}

    CheckRegions --> Contained{Fully Contained<br/>in Any Region?}
    Contained -->|Yes| UpdateAccess[Update lastAccessedAt]
    Contained -->|No| CheckOverlap

    UpdateAccess --> UseLocal[Use Local RBush Tree]

    CheckOverlap{Calculate Overlap<br/>Percentage}
    CheckOverlap -->|>= 80%| HighOverlap[High Overlap]
    CheckOverlap -->|< 80%| LowOverlap[Fetch New Data]

    HighOverlap --> UseLocal

    LowOverlap --> APICall[API: getMarkersInBounds]
    APICall --> FilterDupes[Filter Duplicates]
    FilterDupes --> InsertTree[Insert Minimal Nodes to RBush<br/>coordinates + ID only]
    InsertTree --> UpdateData[Update markerData Map<br/>full marker objects]
    UpdateData --> MarkNew[markRegionAsLoaded]

    MarkNew --> StoreMetadata[Store Region Metadata:<br/>- bounds<br/>- markerIds<br/>- loadedAt<br/>- lastAccessedAt]

    StoreMetadata --> CheckLimits{Limits Exceeded?}
    CheckLimits -->|No| Done[Done]
    CheckLimits -->|Yes| TriggerEvict[Trigger LRU Eviction]

    UseLocal --> Done
    TriggerEvict --> Done

    style UseLocal fill:#c8e6c9
    style APICall fill:#fff4e1
    style TriggerEvict fill:#ffe1e1
    style Done fill:#c8e6c9
```

**Key Points:**

- Fully contained viewports never trigger API calls
- 80% overlap threshold (OVERLAP_THRESHOLD) balances data freshness vs network efficiency
- Duplicate markers filtered before insertion
- Region metadata tracked for LRU eviction
- Incremental loading: new data appends, doesn't replace
- Tree-data separation: Minimal nodes in tree, full data in markerData Map
- visibleMarkerIds computed from tree queries, full markers fetched from markerData

## Prefetch Flow

Background prefetching for seamless panning experience:

```mermaid
flowchart TD
    Start[Viewport Updated] --> GetCenter[Get Current Center]
    GetCenter --> CheckLast{Previous Center<br/>Exists?}

    CheckLast -->|No| SaveCenter[Save Current Center]
    CheckLast -->|Yes| CalcDiff[Calculate Lat/Lng Difference]

    CalcDiff --> CheckThreshold{Movement ><br/>10% Viewport?}
    CheckThreshold -->|No| SaveCenter
    CheckThreshold -->|Yes| NormalizePan[Normalize Pan Direction]

    NormalizePan --> SaveDirection[Save panDirection Vector]
    SaveDirection --> CalcAdjacent[Calculate Adjacent Region<br/>in Pan Direction]

    CalcAdjacent --> CheckLoaded{Adjacent Region<br/>Already Loaded?}
    CheckLoaded -->|Yes| Skip[Skip Prefetch]
    CheckLoaded -->|No| BGFetch[Background Fetch<br/>Silent, No Loading UI]

    BGFetch --> Success{Fetch Success?}
    Success -->|Yes| AddMarkers[addMarkersBatch]
    Success -->|No| Ignore[Ignore Error Silently]

    AddMarkers --> MarkLoaded[markRegionAsLoaded]
    MarkLoaded --> Done[Done]

    Skip --> Done
    SaveCenter --> Done
    Ignore --> Done

    style BGFetch fill:#fff4e1
    style AddMarkers fill:#c8e6c9
    style Ignore fill:#ffe1e1
    style Done fill:#c8e6c9
```

**Key Points:**

- Only triggers on significant movement (>10% viewport)
- Pan direction calculated from center point movement
- Silent failure: errors don't affect main UI
- Prefetched data immediately available for next viewport change
- Already loaded regions skipped to avoid duplicate work

## LRU Eviction Flow

Automatic memory management when limits exceeded:

```mermaid
flowchart TD
    Start[Region Loaded/Accessed] --> CheckLimits{Check Limits}

    CheckLimits --> RegionCount{Region Count<br/>> 10?}
    CheckLimits --> MarkerCount{Total Markers<br/>> 10,000?}

    RegionCount -->|No| NoEvict1[No Eviction Needed]
    MarkerCount -->|No| NoEvict2[No Eviction Needed]

    RegionCount -->|Yes| NeedEvict
    MarkerCount -->|Yes| NeedEvict[Eviction Needed]

    NeedEvict --> SortLRU[Sort Regions by<br/>lastAccessedAt]
    SortLRU --> FilterEvict[Filter: Regions Not<br/>Accessed in 1+ min]

    FilterEvict --> CheckEvictable{Evictable<br/>Regions Found?}
    CheckEvictable -->|No| WarnLog[Log Warning:<br/>All Recently Accessed]
    CheckEvictable -->|Yes| SelectOldest[Select Oldest Region]

    SelectOldest --> CollectNodes[Collect RBush Nodes<br/>for Region's Markers]
    CollectNodes --> RemoveTree[Remove Nodes from Tree]
    RemoveTree --> RemoveData[Delete from markerData]
    RemoveData --> RemoveRegion[Remove from loadedRegions]
    RemoveRegion --> LogEvict[Log Eviction Details]

    LogEvict --> Done[Done]

    WarnLog --> Done
    NoEvict1 --> Done
    NoEvict2 --> Done

    style NeedEvict fill:#ffe1e1
    style RemoveTree fill:#ffe1e1
    style Done fill:#c8e6c9
```

**Key Points:**

- Hard limits: 10 regions OR 10,000 markers
- Only evicts regions not accessed for 1+ minute
- LRU (Least Recently Used) eviction strategy
- Reference counting protects shared markers across overlapping regions
- Complete cleanup: tree + index + region metadata
- Graceful degradation if all regions recently accessed

## RBush Spatial Index

**Tree-Data Separation**: RBush nodes contain only spatial data (coordinates + ID). Full marker data stored in separate Map<id, Marker>.

```mermaid
graph TD
    subgraph "Index Management Strategy"
        A[Marker Update Operation] --> B{Operation Type}
        B -->|Batch ≥ 200| Rebuild[Bulk Rebuild Strategy]
        B -->|Batch < 200| Incremental[Incremental Update]
        B -->|Single CRUD| SingleOp[Single Operation]

        Rebuild --> GetAll[Get All from markerData]
        GetAll --> NewTree[Create New RBush]
        NewTree --> BulkLoad[tree.load minimal nodes<br/>coords + ID only]

        Incremental --> Loop[For Each Marker]
        Loop --> CheckExist{Exists?}
        CheckExist -->|New| Insert[tree.insert minimal node]
        CheckExist -->|Coords Changed| Replace[tree.remove + insert]
        CheckExist -->|Only Data Changed| SkipTree[Update markerData only<br/>skip tree update]

        SingleOp --> CRUD{CRUD Type}
        CRUD -->|Add| InsertSingle[markerData.set + tree.insert]
        CRUD -->|Update Coords| UpdateSingle[markerData.set + tree.remove + insert]
        CRUD -->|Update Data Only| UpdateData[markerData.set only]
        CRUD -->|Delete| DeleteSingle[markerData.delete + tree.remove]

        BulkLoad --> Done[Update Store]
        Insert --> Done
        Replace --> Done
        SkipTree --> Done
        InsertSingle --> Done
        UpdateSingle --> Done
        UpdateData --> Done
        DeleteSingle --> Done
    end

    subgraph "Viewport Querying"
        Q1[Viewport Bounds] --> Q2[Convert to BBox]
        Q2 --> Q3[tree.search bbox]
        Q3 --> Q4[Extract IDs from nodes]
        Q4 --> Q5[Lookup full data from markerData]
        Q5 --> Q6[Filter Dateline Cases]
        Q6 --> Q7[isMarkerInBounds check]
        Q7 --> Q8[Return Visible Markers]
    end

    subgraph "Region-Aware Loading"
        R1[New Region Request] --> R2{isRegionLoaded?}
        R2 -->|Yes| R3[Use Existing Tree]
        R2 -->|No| R4[Fetch from API]
        R4 --> R5[addMarkersBatch]
        R5 --> R6[Incremental Insert]
        R6 --> R7[markRegionAsLoaded]
    end

    style Rebuild fill:#fff4e1
    style Incremental fill:#c8e6c9
    style Q3 fill:#e1f5ff
    style R3 fill:#c8e6c9
```

## Performance Optimizations

### Batch Processing

- Streaming updates batched every 100ms
- Each batch written to store once
- Reduces React re-renders

### Memoization

```javascript
// Layers wrapped with memo
const HeatmapLayer = memo(() => { ... })

// Expensive calculations cached
const visibleMarkers = useMemo(() =>
  rbush.search(viewport), [viewport]
)
```

### Selective Rendering

```mermaid
graph LR
    Update[State Update] --> Check{Which Layer<br/>Affected?}
    Check -->|Heatmap Data| H[Heatmap Re-render]
    Check -->|Cluster Data| C[Cluster Re-render]
    Check -->|Marker Data| M[Marker Re-render]
    Check -->|None| Skip[Skip Re-render]

    style Skip fill:#c8e6c9
```

## Region-Based Loading Strategy

```mermaid
graph TD
    Request[Viewport Request] --> CheckRegion{Region Check}

    CheckRegion -->|Fully Contained| UseLocal[Use Local RBush]
    CheckRegion -->|80%+ Overlap| UseLocal
    CheckRegion -->|< 80% Overlap| Fetch[Fetch from Backend]

    Fetch --> AddBatch[Add to Store]
    AddBatch --> MarkRegion[Mark Region Loaded]
    MarkRegion --> CheckLimits{Limits?}

    CheckLimits -->|Exceeded| Evict[LRU Eviction]
    CheckLimits -->|OK| Return2[Return Data]
    Evict --> Return2

    UseLocal --> Return[Return from Tree]
    Return --> End([Done])
    Return2 --> End

    style UseLocal fill:#c8e6c9
    style Return fill:#c8e6c9
    style End fill:#c8e6c9
```

## Viewport Restore Flow

Seamless navigation back to previous context:

```mermaid
flowchart TD
    Start[User Selects Marker] --> Save[Save Current State]
    Save --> SaveID[setPreviousMarkerId]
    Save --> SaveVP[setPreviousViewport<br/>center + zoom]

    SaveVP --> Navigate[Navigate to Detail View]
    Navigate --> UserView[User Views/Edits Marker]

    UserView --> Back[User Clicks Back/Close]
    Back --> CheckSaved{Previous State<br/>Saved?}

    CheckSaved -->|Yes| RestoreVP[Restore Viewport]
    CheckSaved -->|No| DefaultView[Default Map View]

    RestoreVP --> SetCenter[Set Map Center]
    SetCenter --> SetZoom[Set Map Zoom]
    SetZoom --> ClearState[Clear Previous State]

    ClearState --> Done[Done]
    DefaultView --> Done

    style Save fill:#fff4e1
    style RestoreVP fill:#c8e6c9
    style Done fill:#c8e6c9
```

**Key Points:**

- Prevents disorienting viewport jumps after viewing marker details
- Saves both marker context and exact viewport position
- Clears state after restore to allow new selections
- Falls back to default view if no previous state exists
- Implemented in markerStore actions

## Error Handling

```mermaid
flowchart TD
    Action[API Action] --> Try{Try}
    Try -->|Success| Update[Store Update]
    Try -->|Error| Catch[Error Handler]

    Catch --> Log[Logger.error]
    Log --> Type{Error Type}

    Type -->|Network| Retry[Retry Logic]
    Type -->|Auth| Login[Redirect to Login]
    Type -->|Validation| Toast[Error Toast]
    Type -->|Unknown| Toast

    Retry --> Count{Retry < 3?}
    Count -->|Yes| Try
    Count -->|No| Toast

    Update --> Success[Success Toast]
    Toast --> End([Done])
    Success --> End
    Login --> End

    style Success fill:#c8e6c9
    style Toast fill:#ffe1e1
```
