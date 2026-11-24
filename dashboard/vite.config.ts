import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// Vite build and dev-server config for the dashboard.
// - base: URL prefix for every asset. GitHub Pages serves under /<repo-name>/,
//   so the Pages workflow sets VITE_BASE_PATH=/baseline-updates/. Docker,
//   server/build.sh and local dev use "/". src/lib/publicUrl.ts reads the same value
//   (import.meta.env.BASE_URL) when it builds JSON and image URLs.
// - plugins: React (JSX, fast refresh) and Tailwind CSS v4.
// - alias: "@/x" in imports means "src/x" (tsconfig.app.json has the same).
// GitHub Pages serves under /<repo-name>/. Override with VITE_BASE_PATH for local (/).
const base = process.env.VITE_BASE_PATH || '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
