# Screenshots Directory

## Required Screenshots

Replace placeholder images with actual screenshots showing markers:

### Map Views (with markers visible)

- **overview.png** - Initial Alaska map view
- **heatmap-view.png** - Heatmap visualization (zoom ≤6)
- **cluster-view.png** - Clustered markers (zoom 7-9)
- **marker-view.png** - Individual markers (zoom 10-12)
- **editable-view.png** - Draggable markers (zoom ≥13)

### UI Components

- **sidebar.png** - Sidebar showing marker list with actual data

### Future Screenshots

- edit-modal.png (when marker edit modal is implemented)
- authentication-flow.png (optional)

## How to Generate Screenshots

1. **Seed data**: Run `npm run grpc:seed` to add 100 sample markers
2. **Start app**: Run `npm run grpc:server` and `npm run dev`
3. **Navigate**: Pan to areas with markers (check console for loaded regions)
4. **Zoom levels**: Switch between different zoom levels to capture each view
5. **Take screenshots**: Use your OS screenshot tool
6. **Save**: Replace the placeholder images in this directory

## Guidelines

- Use consistent window size across all screenshots
- Ensure markers are clearly visible
- Include UI elements (sidebar, zoom controls)
- Use high-resolution images (at least 1920x1080 recommended)
