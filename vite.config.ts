import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Node's `process`, typed here so the app's tsconfig doesn't need Node types.
declare const process: { env: Record<string, string | undefined> }

// On GitHub Pages the app lives under /<repo>/; the deploy workflow sets BASE_PATH.
const base = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Breathing',
        short_name: 'Breathing',
        description: 'Guided breathwork with clear visual and audio cues.',
        theme_color: '#f6f5f1',
        background_color: '#f6f5f1',
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        // Cache the whole app (including the ticker worker) so it works offline.
        globPatterns: ['**/*.{js,css,html,svg,png}'],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
