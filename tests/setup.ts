// Vitest setup and configuration

import { afterEach, vi } from 'vitest'

// Mock Google Maps API
global.google = {
  maps: {
    LatLng: class {
      constructor(public latitude: number, public longitude: number) {}
      lat() {
        return this.latitude
      }
      lng() {
        return this.longitude
      }
    },
    Marker: class {},
    visualization: {
      HeatmapLayer: class {},
    },
    SymbolPath: {
      CIRCLE: 0,
    },
  },
} as unknown as typeof globalThis.google

// Clean up after each test
afterEach(() => {
  vi.clearAllMocks()
})

