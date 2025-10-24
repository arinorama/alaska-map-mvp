/**
 * Container Atom - Semantic Box wrapper
 * Provides common layout patterns with semantic variants
 */

import MuiBox, { BoxProps as MuiBoxProps } from '@mui/material/Box'
import { SxProps, Theme } from '@mui/material/styles'
import { ReactNode } from 'react'

export type ContainerVariant = 'centered' | 'column' | 'row' | 'spaceBetween'
export type ContainerPadding = 'none' | 'sm' | 'md' | 'lg'

interface ContainerProps extends Omit<MuiBoxProps, 'padding'> {
  variant?: ContainerVariant
  padding?: ContainerPadding
  gap?: number
  fullHeight?: boolean
  children: ReactNode
}

/**
 * Variant Configuration
 * Maps semantic variants to flexbox patterns
 */
const variantConfig: Record<ContainerVariant, SxProps<Theme>> = {
  centered: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  column: {
    display: 'flex',
    flexDirection: 'column',
  },
  row: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
  },
  spaceBetween: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
}

/**
 * Padding Configuration
 * Maps semantic padding to spacing units
 */
const paddingConfig: Record<ContainerPadding, number> = {
  none: 0,
  sm: 1,
  md: 2,
  lg: 3,
}

// Container Component
// Semantic layout wrapper
export const Container = ({
  variant = 'column',
  padding = 'none',
  gap = 0,
  fullHeight = false,
  children,
  sx,
  ...props
}: ContainerProps) => {
  const combinedSx: SxProps<Theme> = {
    ...(variantConfig[variant] as Record<string, unknown>),
    p: paddingConfig[padding],
    gap,
    ...(fullHeight && { height: '100%' }),
    ...(sx as Record<string, unknown>),
  }

  return (
    <MuiBox sx={combinedSx} {...props}>
      {children}
    </MuiBox>
  )
}
