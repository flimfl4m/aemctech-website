import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ isSsrBuild }) => ({
  base: '/',
  plugins: [react(), tailwindcss()],
  define: { __BUILD_YEAR__: JSON.stringify(new Date().getUTCFullYear()) },
  server: { proxy: { '/api': 'http://127.0.0.1:4541', '/uploads': 'http://127.0.0.1:4541' } },
  build: {
    target: 'es2022',
    manifest: !isSsrBuild,
    // Pictures that only published markup uses (src/components/Parts.tsx): scripts/prerender.mjs takes them from .ssr/.
    ssrEmitAssets: true,
    copyPublicDir: !isSsrBuild,
    emptyOutDir: true,
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 900,
    assetsInlineLimit: 1024,
    rollupOptions: isSsrBuild ? {} : { input: { main: 'index.html', admin: 'admin/index.html' } },
  },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },
}));
