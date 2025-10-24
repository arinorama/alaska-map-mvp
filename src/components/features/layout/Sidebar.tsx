// Virtualized sidebar for displaying marker list

import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import { FixedSizeList as List } from 'react-window'
import { Text, EmptyState } from '@/components/atoms'
import { ListItem } from '@/components/molecules'
import { useVisibleMarkers, useUIStore } from '@/stores'
import { getMarkerColor, formatCoordinates } from '@/utils/marker'

interface SidebarProps {
  width?: number
  height?: number
}

export function Sidebar({ width = 320, height = 600 }: SidebarProps) {
  const markers = useVisibleMarkers()
  const setSelectedMarkerId = useUIStore((state) => state.setSelectedMarkerId)

  const handleMarkerClick = (markerId: string) => {
    setSelectedMarkerId(markerId)
  }

  const Row = ({ index, style }: { index: number; style: React.CSSProperties }) => {
    const marker = markers[index]
    if (!marker) {
      return null
    }

    return (
      <ListItem
        title={marker.species}
        subtitle={formatCoordinates(marker.lat, marker.lng)}
        badge={{
          color: getMarkerColor(marker.species),
          size: 'small',
        }}
        onClick={() => handleMarkerClick(marker.id)}
        style={style}
      />
    )
  }

  return (
    <Paper
      elevation={3}
      sx={{
        width: width,
        height: height,
        borderRadius: 1,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box
        sx={{
          px: 2,
          py: 2,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Text variant="heading" weight={600}>
          Visible Species ({markers.length})
        </Text>
      </Box>

      {markers.length > 0 ? (
        <List height={height - 54} itemCount={markers.length} itemSize={60} width={width}>
          {Row}
        </List>
      ) : (
        <EmptyState message="No species in viewport" />
      )}
    </Paper>
  )
}
