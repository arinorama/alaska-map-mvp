import { Typography, TypographyProps } from '@mui/material'
import { ElementType, ReactNode } from 'react'

/**
 * Semantic Text Variants
 * Each variant has default component and spacing
 */
export type TextVariant =
  // Page level typography
  | 'pageTitle' // h1, large page heading
  | 'pageSubtitle' // h2, page subtitle
  | 'sectionTitle' // h3, section heading

  // Component level typography
  | 'title' // h4, card/modal title
  | 'subtitle' // h5, card/modal subtitle
  | 'heading' // h6, small heading

  // Body text
  | 'body' // body1, default text
  | 'bodySecondary' // body1, secondary color
  | 'label' // body2, medium weight
  | 'description' // body2, secondary color
  | 'small' // caption, small text
  | 'smallSecondary' // caption, secondary color

  // Specialized
  | 'error' // error colored text
  | 'success' // success colored text
  | 'code' // monospace text

export type TextWeight = 300 | 400 | 500 | 600 | 700
export type TextColor =
  | 'primary'
  | 'secondary'
  | 'error'
  | 'warning'
  | 'info'
  | 'success'
  | 'text.primary'
  | 'text.secondary'
  | 'text.disabled'
  | 'inherit'

interface TextProps extends Omit<TypographyProps, 'variant' | 'color'> {
  variant?: TextVariant
  weight?: TextWeight
  color?: TextColor
  children: ReactNode
  noGutterBottom?: boolean // Override default gutterBottom
}

/**
 * Variant Configuration
 * Defines default props for each semantic variant
 */
const variantConfig: Record<
  TextVariant,
  {
    muiVariant: TypographyProps['variant']
    component?: ElementType
    color?: string
    gutterBottom?: boolean
    sx?: TypographyProps['sx']
  }
> = {
  // Page level
  pageTitle: {
    muiVariant: 'h4',
    component: 'h1',
    gutterBottom: true,
    sx: { fontWeight: 500 },
  },
  pageSubtitle: {
    muiVariant: 'h2',
    component: 'h2',
    gutterBottom: true,
    sx: { fontWeight: 500 },
  },
  sectionTitle: {
    muiVariant: 'h3',
    component: 'h3',
    gutterBottom: true,
    sx: { fontWeight: 500 },
  },

  // Component level
  title: {
    muiVariant: 'h4',
    component: 'h2',
    gutterBottom: true,
    sx: { fontWeight: 500 },
  },
  subtitle: {
    muiVariant: 'h5',
    component: 'h3',
    gutterBottom: false,
    sx: { fontWeight: 500 },
  },
  heading: {
    muiVariant: 'h6',
    component: 'h2',
    gutterBottom: false,
    sx: { fontWeight: 600 },
  },

  // Body text
  body: {
    muiVariant: 'body1',
    component: 'p',
    gutterBottom: false,
  },
  bodySecondary: {
    muiVariant: 'body1',
    component: 'p',
    color: 'text.secondary',
    gutterBottom: false,
  },
  label: {
    muiVariant: 'body2',
    component: 'span',
    sx: { fontWeight: 500 },
    gutterBottom: false,
  },
  description: {
    muiVariant: 'body2',
    component: 'p',
    color: 'text.secondary',
    gutterBottom: false,
  },
  small: {
    muiVariant: 'caption',
    component: 'span',
    gutterBottom: false,
  },
  smallSecondary: {
    muiVariant: 'caption',
    component: 'span',
    color: 'text.secondary',
    gutterBottom: false,
  },

  // Specialized
  error: {
    muiVariant: 'body2',
    component: 'span',
    color: 'error',
    gutterBottom: false,
  },
  success: {
    muiVariant: 'body2',
    component: 'span',
    color: 'success.main',
    gutterBottom: false,
  },
  code: {
    muiVariant: 'body2',
    component: 'code',
    sx: { fontFamily: 'monospace', bgcolor: 'grey.100', px: 0.5, borderRadius: 0.5 },
    gutterBottom: false,
  },
}

// Text Component - Semantic text components
export const Text = ({
  variant = 'body',
  weight,
  color,
  noGutterBottom,
  sx,
  component,
  gutterBottom,
  ...props
}: TextProps) => {
  const config = variantConfig[variant]

  // Merge styles: config defaults < sx prop < weight override
  const mergedSx = {
    ...config.sx,
    ...(sx as Record<string, unknown>),
    ...(weight ? { fontWeight: weight } : {}),
  }

  // Determine gutterBottom: explicit prop > noGutterBottom > config default
  const finalGutterBottom =
    gutterBottom !== undefined ? gutterBottom : noGutterBottom ? false : config.gutterBottom

  // Determine component
  const finalComponent = component || config.component

  // Build Typography props
  const typographyProps = {
    ...props,
    variant: config.muiVariant,
    color: color || config.color,
    gutterBottom: finalGutterBottom,
    sx: mergedSx,
    ...(finalComponent && { component: finalComponent }),
  }

  return <Typography {...typographyProps} />
}
