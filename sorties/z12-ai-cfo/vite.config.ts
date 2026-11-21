import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 4000,
    // Les portraits WebP restent des fichiers (cache navigateur) au lieu d'être recopiés en base64
    // dans chaque page : la page d'accueil les affiche plusieurs fois.
    assetsInlineLimit: (fichier: string) => (fichier.endsWith('.webp') ? false : undefined),
    rollupOptions: {
      // Deux pages : l'application (index.html) et la page d'accueil publique (landing.html, servie
      // à /landing.html comme avant), toutes deux sans script externe ni en ligne (CSP script-src 'self').
      input: { main: resolve(__dirname, 'index.html'), landing: resolve(__dirname, 'landing.html') },
      output: {
        // Moteurs d'animation dans leurs propres morceaux, chargés après le premier rendu :
        // GSAP (+ plugins, Lenis) par import() ; les fonctions de Motion par LazyMotion.
        manualChunks(id: string) {
          if (/node_modules\/(gsap|lenis)\//.test(id)) return 'gsap';
        },
      }
    }
  },
});
