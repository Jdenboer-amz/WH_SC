import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Replace 'warehouse-scorecard' with your exact GitHub repo name if different
export default defineConfig({
  plugins: [react()],
  base: '/warehouse-scorecard/',
})
