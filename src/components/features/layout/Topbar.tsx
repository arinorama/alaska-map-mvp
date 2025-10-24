import CloseIcon from '@mui/icons-material/Close'
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted'
import SettingsIcon from '@mui/icons-material/Settings'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import Popover from '@mui/material/Popover'
import Slider from '@mui/material/Slider'
import Switch from '@mui/material/Switch'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Text, Button } from '@/components/atoms'
import { LoginButton } from '@/components/molecules'
import { useUIStore } from '@/stores'

interface TopbarProps {
  sidebarVisible: boolean
  onToggleSidebar: () => void
}

export function Topbar({ sidebarVisible, onToggleSidebar }: TopbarProps) {
  const showMarkers = useUIStore((state) => state.showMarkers)
  const setShowMarkers = useUIStore((state) => state.setShowMarkers)
  const heatmapOpacity = useUIStore((state) => state.heatmapOpacity)
  const setHeatmapOpacity = useUIStore((state) => state.setHeatmapOpacity)

  const [settingsAnchorEl, setSettingsAnchorEl] = useState<null | HTMLElement>(null)
  const settingsOpen = Boolean(settingsAnchorEl)

  const handleSettingsClick = (event: React.MouseEvent<HTMLElement>) => {
    setSettingsAnchorEl(event.currentTarget)
  }

  const handleSettingsClose = () => {
    setSettingsAnchorEl(null)
  }

  return (
    <AppBar
      position="fixed"
      component="header"
      sx={{
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
        color: 'text.primary',
        zIndex: (theme) => theme.zIndex.appBar,
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between', px: { xs: 2, sm: 3 } }}>
        {/* Title on the left */}
        <Text
          variant="heading"
          component="h1"
          weight={700}
          sx={{
            fontSize: { xs: '16px', sm: '20px' },
            display: { xs: 'none', sm: 'block' },
          }}
        >
          Alaska Invasive Species Tracker
        </Text>

        {/* Abbreviated title for mobile */}
        <Text
          variant="heading"
          component="h1"
          weight={700}
          sx={{
            fontSize: '16px',
            display: { xs: 'block', sm: 'none' },
          }}
        >
          Alaska Tracker
        </Text>

        {/* Right side controls */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          {/* 1. Primary Action - Species Panel */}
          <Button
            variant="outlined"
            onClick={onToggleSidebar}
            startIcon={
              <Box sx={{ display: { xs: 'none', sm: 'flex' } }}>
                {sidebarVisible ? <CloseIcon /> : <FormatListBulletedIcon />}
              </Box>
            }
            sx={{
              minWidth: { xs: '40px', sm: '160px' },
              px: { xs: 1, sm: 2 },
            }}
          >
            {/* Mobile: Only icon */}
            <Box sx={{ display: { xs: 'flex', sm: 'none' } }}>
              {sidebarVisible ? <CloseIcon /> : <FormatListBulletedIcon />}
            </Box>
            {/* Desktop: Text with icon */}
            <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
              {sidebarVisible ? 'Close Panel' : 'Species List'}
            </Box>
          </Button>

          {/* 2. Secondary Utility - Settings */}
          <IconButton
            onClick={handleSettingsClick}
            sx={{
              color: 'text.primary',
              '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' },
            }}
            aria-label="settings"
          >
            <SettingsIcon />
          </IconButton>

          {/* Settings Popover */}
          <Popover
            open={settingsOpen}
            anchorEl={settingsAnchorEl}
            onClose={handleSettingsClose}
            anchorOrigin={{
              vertical: 'bottom',
              horizontal: 'right',
            }}
            transformOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            slotProps={{
              paper: {
                sx: {
                  mt: 1,
                  minWidth: 280,
                  maxWidth: 320,
                  boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                },
              },
            }}
          >
            <Box sx={{ p: 2 }}>
              {/* Header */}
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 1.5,
                }}
              >
                <Typography variant="subtitle1" fontWeight={600}>
                  Map Settings
                </Typography>
                <IconButton size="small" onClick={handleSettingsClose}>
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Box>

              <Divider sx={{ mb: 2 }} />

              {/* Visibility Section */}
              <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                VISIBILITY
              </Typography>
              <FormControlLabel
                control={
                  <Switch
                    checked={showMarkers}
                    onChange={(e) => setShowMarkers(e.target.checked)}
                    size="small"
                  />
                }
                label="Show Species"
                sx={{
                  m: 0,
                  mb: showMarkers ? 2 : 0,
                  '& .MuiFormControlLabel-label': {
                    fontSize: '14px',
                    fontWeight: 500,
                  },
                }}
              />

              {/* Heatmap Section */}
              {showMarkers && (
                <>
                  <Divider sx={{ mb: 2 }} />
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ mb: 1, display: 'block' }}
                  >
                    HEATMAP
                  </Typography>
                  <Box sx={{ px: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="body2">Opacity</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {heatmapOpacity}%
                      </Typography>
                    </Box>
                    <Slider
                      value={heatmapOpacity}
                      onChange={(_, value) => {
                        if (typeof value === 'number') {
                          setHeatmapOpacity(value)
                        }
                      }}
                      min={0}
                      max={100}
                      size="small"
                      sx={{
                        '& .MuiSlider-thumb': {
                          width: 14,
                          height: 14,
                        },
                      }}
                    />
                  </Box>
                </>
              )}
            </Box>
          </Popover>

          {/* 3. User Profile - Always rightmost */}
          <LoginButton />
        </Box>
      </Toolbar>
    </AppBar>
  )
}
