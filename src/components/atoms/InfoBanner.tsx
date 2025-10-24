// InfoBanner Atom - Paper-based info display

import Paper from '@mui/material/Paper'
import { SxProps, Theme } from '@mui/material/styles'
import { ReactNode } from 'react'
import { Text } from './Text'

export type BannerVariant = 'info' | 'warning' | 'hint'

interface InfoBannerProps {
  variant?: BannerVariant
  message: ReactNode
  position?: 'top' | 'bottom'
  sx?: SxProps<Theme>
}

const variantConfig: Record<BannerVariant, { bgcolor?: string; color?: string }> = {
  info: {
    bgcolor: 'background.paper',
  },
  warning: {
    bgcolor: 'warning.light',
    color: 'warning.contrastText',
  },
  hint: {
    bgcolor: 'info.light',
    color: 'info.contrastText',
  },
}

// InfoBanner Component
export const InfoBanner = ({
  variant = 'info',
  message,
  position = 'top',
  sx,
}: InfoBannerProps) => {
  const config = variantConfig[variant]

  return (
    <Paper
      elevation={1}
      sx={{
        position: 'absolute',
        [position]: 80,
        left: '50%',
        transform: 'translateX(-50%)',
        px: 2,
        py: 1,
        pointerEvents: 'none',
        bgcolor: config.bgcolor,
        color: config.color,
        ...sx,
      }}
    >
      {typeof message === 'string' ? (
        <Text variant="small" component="div" color="inherit">
          {message}
        </Text>
      ) : (
        message
      )}
    </Paper>
  )
}
