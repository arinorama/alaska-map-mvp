// StatusBadge Atom - Colored indicator badges

import MuiAvatar from '@mui/material/Avatar'
import { SxProps, Theme } from '@mui/material/styles'

export type BadgeVariant = 'species' | 'status' | 'count'
export type BadgeSize = 'small' | 'medium' | 'large'

interface StatusBadgeProps {
  variant?: BadgeVariant
  size?: BadgeSize
  color?: string
  label?: string | number
  sx?: SxProps<Theme>
}

const sizeConfig: Record<BadgeSize, { width: number; height: number; fontSize?: string }> = {
  small: { width: 12, height: 12 },
  medium: { width: 24, height: 24, fontSize: '12px' },
  large: { width: 32, height: 32, fontSize: '14px' },
}

// StatusBadge Component
// Displays colored indicators or count badges
export const StatusBadge = ({
  variant = 'species',
  size = 'small',
  color,
  label,
  sx,
}: StatusBadgeProps) => {
  const sizeStyle = sizeConfig[size]

  return (
    <MuiAvatar
      sx={{
        width: sizeStyle.width,
        height: sizeStyle.height,
        fontSize: sizeStyle.fontSize,
        bgcolor: color || 'primary.main',
        ...(variant === 'species' &&
          size === 'small' && {
            border: '2px solid',
            borderColor: 'background.paper',
          }),
        ...sx,
      }}
    >
      {label || ''}
    </MuiAvatar>
  )
}
