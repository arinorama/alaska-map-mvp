import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Paper, { PaperProps } from '@mui/material/Paper'
import { useTheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useState, ReactNode, useRef } from 'react'
import Draggable, { DraggableEvent, DraggableData } from 'react-draggable'

export type DialogSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

interface DialogWrapperProps {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  actions?: ReactNode
  maxWidth?: DialogSize
  fullScreenMobile?: boolean
  draggable?: boolean
  storageKey?: string
}

//Draggable Paper Component for Dialog
function DraggablePaper(
  props: PaperProps & {
    onDragStop?: (e: DraggableEvent, data: DraggableData) => void
    position?: { x: number; y: number }
  }
) {
  const { onDragStop, position, ...paperProps } = props
  const nodeRef = useRef<HTMLDivElement>(null)

  return (
    <Draggable
      nodeRef={nodeRef}
      handle="#draggable-dialog-title"
      cancel={'[class*="MuiDialogContent-root"]'}
      onStop={onDragStop}
      position={position}
    >
      <Paper ref={nodeRef} {...paperProps} />
    </Draggable>
  )
}

// DialogWrapper Component
export const DialogWrapper = ({
  open,
  onClose,
  title,
  children,
  actions,
  maxWidth = 'sm',
  fullScreenMobile = true,
  draggable = false,
  storageKey,
}: DialogWrapperProps) => {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const fullScreen = fullScreenMobile && isMobile

  // Load saved position from localStorage
  const [position, setPosition] = useState<{ x: number; y: number }>(() => {
    if (!draggable || !storageKey) {
      return { x: 0, y: 0 }
    }

    try {
      const saved = localStorage.getItem(storageKey)
      if (saved) {
        const parsed = JSON.parse(saved) as { x: number; y: number }
        return parsed
      }
    } catch (error) {
      console.error('Failed to load dialog position:', error)
    }
    return { x: 0, y: 0 }
  })

  // Save position to localStorage on drag stop
  const handleDragStop = (_e: DraggableEvent, data: DraggableData) => {
    const newPosition = { x: data.x, y: data.y }
    setPosition(newPosition)

    // Save immediately after drag
    if (draggable && storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(newPosition))
      } catch (error) {
        console.error('Failed to save dialog position:', error)
      }
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={maxWidth}
      fullWidth
      fullScreen={fullScreen}
      PaperComponent={draggable && !fullScreen ? DraggablePaper : undefined}
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore - PaperProps needed for custom PaperComponent props
      PaperProps={
        draggable && !fullScreen
          ? {
              onDragStop: handleDragStop,
              position: position,
            }
          : undefined
      }
    >
      {title && (
        <DialogTitle
          id={draggable ? 'draggable-dialog-title' : undefined}
          sx={
            draggable && !fullScreen
              ? {
                  cursor: 'move',
                  userSelect: 'none',
                }
              : undefined
          }
        >
          {title}
        </DialogTitle>
      )}

      <DialogContent sx={{ pt: 4, px: 3, pb: 2 }}>{children}</DialogContent>

      {actions && <DialogActions sx={{ px: 3, pb: 2 }}>{actions}</DialogActions>}
    </Dialog>
  )
}
