import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  // Supabase sends sign-up and password links to localhost:3000 by default.
  server: { port: 3000, strictPort: true },
  test: { environment: 'jsdom' },
})
