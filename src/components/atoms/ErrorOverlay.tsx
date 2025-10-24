// ErrorOverlay Atom - Error message overlay

import MuiBox from '@mui/material/Box'
import { Text } from './Text'

export type ErrorSeverity = 'error' | 'warning'
export type OverlayPosition = 'top' | 'center'

interface ErrorOverlayProps {
  message: string
  severity?: ErrorSeverity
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

const severityConfig: Record<ErrorSeverity, { bgcolor: string; color: string }> = {
  error: {
    bgcolor: 'error.main',
    color: 'white',
  },
  warning: {
    bgcolor: 'warning.main',
    color: 'white',
  },
}

// ErrorOverlay Component
export const ErrorOverlay = ({
  message,
  severity = 'error',
  position = 'top',
}: ErrorOverlayProps) => {
  const config = severityConfig[severity]

  return (
    <MuiBox
      sx={{
        ...positionStyles[position],
        bgcolor: config.bgcolor,
        color: config.color,
        px: 3,
        py: 1.5,
        borderRadius: 1,
        boxShadow: 3,
        zIndex: 1000,
      }}
    >
      <Text variant="body" color="inherit">
        {message}
      </Text>
    </MuiBox>
  )
}
