// ZoomIndicator Atom

import MuiBox from '@mui/material/Box'
import { Text } from './Text'

export type IndicatorPosition = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'

interface ZoomIndicatorProps {
  zoom: number
  layer: string
  position?: IndicatorPosition
}

const positionStyles: Record<IndicatorPosition, React.CSSProperties> = {
  topLeft: {
    position: 'absolute',
    top: '20px',
    left: '20px',
  },
  topRight: {
    position: 'absolute',
    top: '20px',
    right: '20px',
  },
  bottomLeft: {
    position: 'absolute',
    bottom: '20px',
    left: '20px',
  },
  bottomRight: {
    position: 'absolute',
    bottom: '20px',
    right: '20px',
  },
}

// ZoomIndicator Component
export const ZoomIndicator = ({ zoom, layer, position = 'bottomRight' }: ZoomIndicatorProps) => {
  return (
    <MuiBox
      sx={{
        ...positionStyles[position],
        bgcolor: 'rgba(0, 0, 0, 0.7)',
        color: 'white',
        px: 1.5,
        py: 1,
        borderRadius: 1,
        fontFamily: 'monospace',
        fontSize: '12px',
        zIndex: 1000,
      }}
    >
      <Text variant="small" color="inherit" component="span">
        Zoom: {zoom.toFixed(1)} | Layer: {layer}
      </Text>
    </MuiBox>
  )
}
