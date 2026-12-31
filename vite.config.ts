import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
declare const process: { env: Record<string, string | undefined> };
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react(), VitePWA({ registerType: 'autoUpdate', manifest: false,
    workbox: { globPatterns: ['**/*.{js,css,html,svg,png,jpg,webmanifest}'], maximumFileSizeToCacheInBytes: 3 * 1024 * 1024 } })],
  build: { rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
});
