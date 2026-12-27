import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Absolute asset paths are required for BrowserRouter deep links.
export default defineConfig({ plugins: [react()], base: '/' })
