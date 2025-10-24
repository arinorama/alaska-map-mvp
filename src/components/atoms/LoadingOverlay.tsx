// LoadingOverlay Atom - Loading indicator overlay

import MuiBox from '@mui/material/Box'
import { Text } from './Text'

export type OverlayPosition = 'top' | 'center'

interface LoadingOverlayProps {
  message?: string
  position?: OverlayPosition
}

const positionStyles: Record<OverlayPosition, React.CSSProperties> = {
  top: {
    position: 'absolute',
    top: '20px',
    left: '50%',
    transform: 'translateX(-50%)',
  },
  center: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
  },
}

// LoadingOverlay Component
export const LoadingOverlay = ({
  message = 'Loading...',
  position = 'top',
}: LoadingOverlayProps) => {
  return (
    <MuiBox
      sx={{
        ...positionStyles[position],
        bgcolor: 'rgba(255, 255, 255, 0.95)',
        px: 3,
        py: 1.5,
        borderRadius: 1,
        boxShadow: 2,
        zIndex: 1000,
      }}
    >
      <Text variant="label">{message}</Text>
    </MuiBox>
  )
}
