import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // API Configuration
    VITE_API_URL: JSON.stringify(process.env.VITE_API_URL || 'http://localhost:5000'),
    VITE_NODE_ENV: JSON.stringify(process.env.VITE_NODE_ENV || 'development')
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false
      }
    }
  }
})
