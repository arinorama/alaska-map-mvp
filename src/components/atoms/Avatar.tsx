// Avatar Atom - Semantic avatar component

import MuiAvatar from '@mui/material/Avatar'
import { SxProps, Theme } from '@mui/material/styles'
import { ReactNode } from 'react'

export type AvatarVariant = 'user' | 'indicator' | 'icon'
export type AvatarSize = 'small' | 'medium' | 'large'

interface AvatarProps {
  variant?: AvatarVariant
  size?: AvatarSize
  src?: string
  alt?: string
  children?: ReactNode
  bgcolor?: string
  sx?: SxProps<Theme>
}

// Size Configuration
const sizeConfig: Record<AvatarSize, { width: number; height: number; fontSize?: string }> = {
  small: { width: 24, height: 24, fontSize: '12px' },
  medium: { width: 32, height: 32, fontSize: '14px' },
  large: { width: 40, height: 40, fontSize: '16px' },
}

// Avatar Component
export const Avatar = ({
  variant = 'user',
  size = 'medium',
  src,
  alt,
  children,
  bgcolor,
  sx,
}: AvatarProps) => {
  const sizeStyle = sizeConfig[size]

  return (
    <MuiAvatar
      src={src}
      alt={alt}
      sx={{
        width: sizeStyle.width,
        height: sizeStyle.height,
        fontSize: sizeStyle.fontSize,
        bgcolor: bgcolor || (variant === 'user' ? 'primary.main' : 'grey.400'),
        ...sx,
      }}
    >
      {children}
    </MuiAvatar>
  )
}
