import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  // Build de démonstration (npm run build:demo) : chemins relatifs, publiable comme page autonome.
  base: mode === 'demo' ? './' : '/',
  plugins: [react()],
  server: {
    port: 3000,
    host: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      output: {
        // manualChunks disabled to force cache bust
      }
    }
  },
}));
