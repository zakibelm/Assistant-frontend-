// MODE DÉMONSTRATION DU BAC À SABLE — n'entre jamais dans la livraison.
// Build statique autonome de la variante : l'API est remplacée par demo/installer.ts (réponses figées
// capturées sur le vrai serveur), puis demo/inline.mjs réunit tout dans un seul dist/index.html.
import { defineConfig, mergeConfig, type Plugin } from 'vite';
import base from './vite.config';

const injecterDemo: Plugin = {
  name: 'atelier-demo-hors-ligne',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replace(
      '<script type="module" src="/src/main.tsx"></script>',
      '<script type="module" src="/demo/installer.ts"></script>\n    <script type="module" src="/src/main.tsx"></script>',
    ),
  },
};

export default defineConfig((env) =>
  mergeConfig(typeof base === 'function' ? base(env) : base, {
    base: './',
    plugins: [injecterDemo],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      assetsInlineLimit: 100_000_000,
      cssCodeSplit: false,
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
  }),
);
