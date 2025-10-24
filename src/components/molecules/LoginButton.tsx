// Login/Logout button component

import AccountCircleIcon from '@mui/icons-material/AccountCircle'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Tooltip from '@mui/material/Tooltip'
import { useState } from 'react'
import { Text, Avatar } from '@/components/atoms'
import { useAuth } from '@/hooks/useAuth'

export function LoginButton() {
  const { user, isAuthenticated, login, logout } = useAuth()
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  const open = Boolean(anchorEl)

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (isAuthenticated) {
      setAnchorEl(event.currentTarget)
    } else {
      login()
    }
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  const handleLogout = () => {
    handleClose()
    logout()
  }

  if (isAuthenticated && user) {
    return (
      <>
        <Tooltip title={user.name || user.email}>
          <IconButton onClick={handleClick} sx={{ p: 0.5 }}>
            <Avatar variant="user" size="medium" src={user.picture} alt={user.name || user.email}>
              {user.name?.charAt(0).toUpperCase() || user.email.charAt(0).toUpperCase()}
            </Avatar>
          </IconButton>
        </Tooltip>

        <Menu
          anchorEl={anchorEl}
          open={open}
          onClose={handleClose}
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'right',
          }}
          transformOrigin={{
            vertical: 'top',
            horizontal: 'right',
          }}
        >
          <MenuItem onClick={handleLogout}>
            <Text variant="error">Logout</Text>
          </MenuItem>
        </Menu>
      </>
    )
  }

  return (
    <Tooltip title="Sign in with Google">
      <IconButton
        onClick={handleClick}
        sx={{
          color: 'text.primary',
          '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' },
        }}
        aria-label="login"
      >
        <AccountCircleIcon />
      </IconButton>
    </Tooltip>
  )
}
