import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const siteUrl = (env.VITE_SITE_URL || '').replace(/\/$/, '')

  return {
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.png',
          'favicon-32.png',
          'og-image.jpg',
          'icons/apple-touch-icon.png',
          'brand/assets/logo-circular.png',
          'brand/assets/logo-principal.png',
          'brand/assets/logo-principal-slogan.png',
          'brand/assets/pattern-rombos.svg',
          'brand/assets/icon-anticucho.png',
          'brand/assets/icon-fuego.png',
        ],
        manifest: {
          name: 'Sumaq Park · Carta digital',
          short_name: 'Sumaq Park',
          description:
            'Carta digital de Sumaq Park: anticuchos, picarones y parrillas. Pedidos por WhatsApp. Precios en soles.',
          theme_color: '#6D1831',
          background_color: '#F2EBDF',
          display: 'standalone',
          orientation: 'portrait-primary',
          lang: 'es-PE',
          start_url: '/',
          scope: '/',
          categories: ['food', 'lifestyle'],
          icons: [
            {
              src: 'icons/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'icons/icon-maskable-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: 'icons/icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp,woff2}'],
          globIgnores: ['brand/pages/**', 'brand/extracted/**'],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              },
            },
          ],
        },
      }),
      {
        name: 'html-social-meta',
        transformIndexHtml(html) {
          const url = siteUrl || ''
          const ogImage = siteUrl ? `${siteUrl}/og-image.jpg` : '/og-image.jpg'
          return html
            .replaceAll('__SITE_URL__', url)
            .replaceAll('__OG_IMAGE__', ogImage)
        },
      },
    ],
  }
})
