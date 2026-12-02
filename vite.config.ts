import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base works on GitHub Pages (/campfire-brawl/), Vercel, Netlify, etc.
export default defineConfig({
  base: './',
  plugins: [react()],
})
