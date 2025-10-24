/**
 * Main application component
 * Assembles the map, authentication, and UI elements
 */

import Box from '@mui/material/Box'
import Drawer from '@mui/material/Drawer'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { APIProvider } from '@vis.gl/react-google-maps'
import { useState } from 'react'
import { Container, Text, InfoBanner } from '@/components/atoms'
import { Topbar, Sidebar } from '@/components/features/layout'
import { MapView, MarkerEditModal } from '@/components/features/map'
import { useMarkerStream } from '@/hooks/useMarkerStream'
import { useUIStore } from '@/stores'

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
const GOOGLE_OAUTH_CLIENT_ID = import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID || ''

function App() {
  const [sidebarVisible, setSidebarVisible] = useState(false)
  const selectedMarkerId = useUIStore((state) => state.selectedMarkerId)
  const setSelectedMarkerId = useUIStore((state) => state.setSelectedMarkerId)

  // Enable streaming (will be skipped in mock mode if desired)
  useMarkerStream(true)

  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <Container
        variant="centered"
        fullHeight
        padding="lg"
        gap={2}
        sx={{ bgcolor: 'background.default' }}
      >
        <Text variant="pageTitle">Configuration Error</Text>
        <Text variant="body" gutterBottom>
          Please set VITE_GOOGLE_MAPS_API_KEY in your .env file
        </Text>
        <Text variant="description">See .env.example for instructions</Text>
      </Container>
    )
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_OAUTH_CLIENT_ID}>
      <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={['visualization', 'marker']}>
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            height: '100vh',
            overflow: 'hidden',
          }}
        >
          {/* Topbar */}
          <Topbar
            sidebarVisible={sidebarVisible}
            onToggleSidebar={() => setSidebarVisible(!sidebarVisible)}
          />

          {/* Main map */}
          <MapView />

          {/* Mobile Sidebar - Drawer */}
          <Drawer
            anchor="right"
            open={sidebarVisible}
            onClose={() => setSidebarVisible(false)}
            variant="temporary"
            ModalProps={{
              keepMounted: true, // Better mobile performance
            }}
            sx={{
              display: { xs: 'block', sm: 'none' },
              '& .MuiDrawer-paper': {
                width: 320,
                mt: 8, // Account for AppBar height (64px)
              },
            }}
          >
            <Sidebar width={320} height={window.innerHeight - 64} />
          </Drawer>

          {/* Desktop Sidebar - Fixed Position */}
          {sidebarVisible && (
            <Box
              sx={{
                position: 'absolute',
                top: 80,
                right: 20,
                zIndex: 10,
                display: { xs: 'none', sm: 'block' },
              }}
            >
              <Sidebar width={320} height={window.innerHeight - 96} />
            </Box>
          )}

          {/* Edit Modal for existing markers */}
          {selectedMarkerId && (
            <MarkerEditModal
              markerId={selectedMarkerId}
              hideCoordinates={true}
              onClose={() => setSelectedMarkerId(null)}
            />
          )}

          {/* Info banner */}
          <InfoBanner
            variant="info"
            message={
              <Text variant="small" component="div">
                <strong>Zoom Levels:</strong> ≤6: Heatmap | 7-9: Clusters | 10-12: Markers | ≥13:
                Editable
              </Text>
            }
            sx={{ display: { xs: 'none', lg: 'block' } }}
          />
        </Box>
      </APIProvider>
    </GoogleOAuthProvider>
  )
}

export default App
