import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Salon Éclat — réservation',
        short_name: 'Salon Éclat',
        description:
          'Consultez les créneaux disponibles du salon et réservez en quelques secondes.',
        lang: 'fr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        // Repris des jetons de styles.css : l'écran de lancement et la
        // barre système doivent prolonger l'interface, pas la contredire.
        background_color: '#faf7f2',
        theme_color: '#a8834e',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        // L'agenda doit refléter l'état réel des réservations : il n'est jamais
        // servi depuis le cache, seule la coquille de l'application l'est.
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/slots') || url.pathname.startsWith('/bookings'),
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
