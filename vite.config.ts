import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src')
      }
    },
    define: {
      // Explicitly define env variables for better type safety
      'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(env.VITE_GOOGLE_MAPS_API_KEY),
      'import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID': JSON.stringify(env.VITE_GOOGLE_OAUTH_CLIENT_ID),
    },
    server: {
      port: 5173,
      // Proxy gRPC requests to mock server in development
      proxy: mode === 'development' && env.VITE_USE_MOCK_GRPC === 'true' ? {
        '/grpc': {
          target: 'http://localhost:8080',
          changeOrigin: true,
        }
      } : undefined
    },
    build: {
      sourcemap: true,
      rollupOptions: {
        output: {
          // Code splitting for better loading performance
          manualChunks: {
            'google-maps': ['@vis.gl/react-google-maps'],
            'grpc': ['@bufbuild/connect-web', '@bufbuild/connect'],
            'vendor': ['react', 'react-dom', 'zustand']
          }
        }
      }
    }
  }
})

