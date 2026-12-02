import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
    plugins: [react()],
    server: {
        host: true,
        allowedHosts: ['comics-viii-mozilla-forecast.trycloudflare.com'],
    },
})
