import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:6003',
        changeOrigin: true,
        secure: false,
      },
      '/socket.io': {
        target: 'http://localhost:6003',
        ws: true,
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:6003',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
