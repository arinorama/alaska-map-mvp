// EmptyState Atom - Display "no data" states

import MuiBox from '@mui/material/Box'
import { ReactNode } from 'react'
import { Container } from './Container'
import { Text } from './Text'

interface EmptyStateProps {
  message: string
  icon?: ReactNode
  action?: ReactNode
}

// Centered message display for empty data states
export const EmptyState = ({ message, icon, action }: EmptyStateProps) => {
  return (
    <Container variant="centered" fullHeight padding="lg" gap={2}>
      {icon && (
        <MuiBox sx={{ color: 'text.disabled', display: 'flex', alignItems: 'center' }}>
          {icon}
        </MuiBox>
      )}
      <Text variant="description">{message}</Text>
      {action && <MuiBox sx={{ mt: 1 }}>{action}</MuiBox>}
    </Container>
  )
}
