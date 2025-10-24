/**
 * Button Atom - Semantic button component
 * Wraps MUI Button with semantic variants
 */

import MuiButton, { ButtonProps as MuiButtonProps } from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import { ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'outlined' | 'text' | 'icon'
export type ButtonSize = 'small' | 'medium' | 'large'

interface ButtonProps extends Omit<MuiButtonProps, 'variant' | 'size' | 'color'> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  startIcon?: ReactNode
  endIcon?: ReactNode
  fullWidth?: boolean
  children: ReactNode
}

/**
 * Variant Configuration
 * Maps semantic variants to MUI props
 */
const variantConfig: Record<
  ButtonVariant,
  {
    muiVariant: MuiButtonProps['variant']
    muiColor: MuiButtonProps['color']
  }
> = {
  primary: {
    muiVariant: 'contained',
    muiColor: 'primary',
  },
  secondary: {
    muiVariant: 'contained',
    muiColor: 'secondary',
  },
  outlined: {
    muiVariant: 'outlined',
    muiColor: 'inherit',
  },
  text: {
    muiVariant: 'text',
    muiColor: 'inherit',
  },
  icon: {
    muiVariant: 'text',
    muiColor: 'inherit',
  },
}

// Button Component
// Semantic button with consistent styling
export const Button = ({
  variant = 'primary',
  size = 'medium',
  loading = false,
  startIcon,
  endIcon,
  fullWidth = false,
  disabled,
  children,
  sx,
  ...props
}: ButtonProps) => {
  const config = variantConfig[variant]

  return (
    <MuiButton
      variant={config.muiVariant}
      color={config.muiColor}
      size={size}
      fullWidth={fullWidth}
      disabled={disabled || loading}
      startIcon={loading ? undefined : startIcon}
      endIcon={loading ? undefined : endIcon}
      sx={{
        ...(variant === 'icon' && {
          minWidth: 'auto',
          p: 1,
        }),
        ...sx,
      }}
      {...props}
    >
      {loading ? (
        <CircularProgress size={size === 'small' ? 16 : size === 'large' ? 24 : 20} />
      ) : (
        children
      )}
    </MuiButton>
  )
}
