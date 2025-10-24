import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { ReactNode } from 'react'

export interface ContextMenuItem {
  label: string
  onClick: () => void
  icon?: ReactNode
}

interface ContextMenuProps {
  open: boolean
  position: { x: number; y: number } | null
  onClose: () => void
  items: ContextMenuItem[]
}

export function ContextMenu({ open, position, onClose, items }: ContextMenuProps) {
  return (
    <Menu
      open={open}
      onClose={onClose}
      anchorReference="anchorPosition"
      anchorPosition={position !== null ? { top: position.y, left: position.x } : undefined}
      slotProps={{
        paper: {
          sx: {
            minWidth: 180,
          },
        },
      }}
    >
      {items.map((item, index) => (
        <MenuItem
          key={index}
          onClick={() => {
            item.onClick()
            onClose()
          }}
        >
          {item.icon && <ListItemIcon>{item.icon}</ListItemIcon>}
          <ListItemText>{item.label}</ListItemText>
        </MenuItem>
      ))}
    </Menu>
  )
}
