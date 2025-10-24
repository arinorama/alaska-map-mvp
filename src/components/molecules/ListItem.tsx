// ListItem Molecule - Sidebar list item pattern

import MuiBox from '@mui/material/Box'
import MuiListItemButton from '@mui/material/ListItemButton'
import { ReactNode } from 'react'
import { StatusBadge } from '@/components/atoms/StatusBadge'
import { Text } from '@/components/atoms/Text'

interface ListItemProps {
  title: string
  subtitle?: string
  badge?: {
    color: string
    size?: 'small' | 'medium' | 'large'
  }
  icon?: ReactNode
  onClick?: () => void
  style?: React.CSSProperties
}

// ListItem Component
export const ListItem = ({ title, subtitle, badge, icon, onClick, style }: ListItemProps) => {
  return (
    <MuiListItemButton
      component="div"
      style={style}
      onClick={onClick}
      sx={{
        borderBottom: 1,
        borderColor: 'divider',
        px: 2,
        py: 1.5,
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
      }}
    >
      {badge && <StatusBadge variant="species" size={badge.size || 'small'} color={badge.color} />}

      {icon && (
        <MuiBox sx={{ display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
          {icon}
        </MuiBox>
      )}

      <MuiBox sx={{ flex: 1, minWidth: 0 }}>
        <Text variant="label" sx={{ mb: 0.25 }}>
          {title}
        </Text>
        {subtitle && (
          <Text
            variant="smallSecondary"
            sx={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              display: 'block',
            }}
          >
            {subtitle}
          </Text>
        )}
      </MuiBox>
    </MuiListItemButton>
  )
}
