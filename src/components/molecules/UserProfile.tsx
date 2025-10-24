// UserProfile Molecule - Avatar + user info display

import MuiBox from '@mui/material/Box'
import { SxProps, Theme } from '@mui/material/styles'
import { Avatar } from '@/components/atoms/Avatar'
import { Text } from '@/components/atoms/Text'

export type UserProfileVariant = 'compact' | 'full'

interface User {
  name?: string
  email: string
  picture?: string
}

interface UserProfileProps {
  user: User
  variant?: UserProfileVariant
  showEmail?: boolean
  onClick?: (event: React.MouseEvent<HTMLElement>) => void
  sx?: SxProps<Theme>
}

// UserProfile Component
export const UserProfile = ({
  user,
  variant = 'full',
  showEmail = true,
  onClick,
  sx,
}: UserProfileProps) => {
  const isCompact = variant === 'compact'

  return (
    <MuiBox
      onClick={onClick}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        bgcolor: 'background.paper',
        px: 2,
        py: 1,
        borderRadius: 1,
        cursor: onClick ? 'pointer' : 'default',
        boxShadow: 1,
        ...(onClick && {
          '&:hover': {
            boxShadow: 2,
          },
        }),
        ...sx,
      }}
    >
      <Avatar variant="user" size="medium" src={user.picture} alt={user.name || user.email}>
        {user.name?.charAt(0).toUpperCase() || user.email.charAt(0).toUpperCase()}
      </Avatar>

      {!isCompact && (
        <MuiBox
          sx={{
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            alignItems: 'flex-start',
          }}
        >
          {user.name && (
            <Text variant="label" sx={{ lineHeight: 1.2 }}>
              {user.name}
            </Text>
          )}
          {showEmail && (
            <Text variant="smallSecondary" sx={{ lineHeight: 1.2 }}>
              {user.email}
            </Text>
          )}
        </MuiBox>
      )}
    </MuiBox>
  )
}
