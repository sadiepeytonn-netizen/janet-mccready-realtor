import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  ssr: { noExternal: ['react-router-dom', 'react-router', 'framer-motion'] },
  build: { chunkSizeWarningLimit: 1200 },
})
