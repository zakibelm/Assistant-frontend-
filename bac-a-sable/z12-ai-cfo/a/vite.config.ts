import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// Build de démonstration : la page d'accueil n'a pas de serveur derrière elle ; ses liens vers la
// connexion et l'inscription ouvrent la démonstration de l'application (index.html), et les icônes
// publiques passent en chemins relatifs. Le build normal garde /login et /register.
const accueilDemo = {
  name: 'accueil-demo',
  transformIndexHtml: {
    order: 'post' as const,
    handler(html: string, ctx: { filename: string }) {
      if (!ctx.filename.endsWith('landing.html')) return html;
      return html.replace(/href="\/(login|register)"/g, 'href="./index.html"').replace(/href="\/(favicon[^"]*)"/g, 'href="./$1"');
    },
  },
};

export default defineConfig(({ mode }) => ({
  // Build de démonstration (npm run build:demo) : chemins relatifs, publiable comme page autonome.
  base: mode === 'demo' ? './' : '/',
  plugins: mode === 'demo' ? [react(), accueilDemo] : [react()],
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
        // manualChunks disabled to force cache bust
      }
    }
  },
}));
