// Build de DÉMONSTRATION autonome (publication sur téléphone, sans serveur) : un seul index.html,
// faux services intégrés au navigateur, données de démonstration fixes, aucune requête externe.
//   npx vite build --config demo/vite.demo.config.ts   →   dist/index.html
// - '@supabase/supabase-js' et '@google/genai' sont remplacés par demo/faux-supabase.ts et
//   demo/fausse-ia.ts : services/*.ts (la logique, inchangée) appellent ces faux clients ;
// - l'adresse de la base et la clé publique écrites dans services/supabaseService.ts sont remplacées
//   par des valeurs factices AVANT le build : elles n'apparaissent pas dans le fichier produit
//   (le build s'arrête si l'adresse réelle y reste) ;
// - une politique connect-src 'none' interdit toute requête réseau à la page.
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const racine = path.resolve(__dirname, '..');
const FAUX = {
  '@supabase/supabase-js': path.join(__dirname, 'faux-supabase.ts'),
  '@google/genai': path.join(__dirname, 'fausse-ia.ts'),
};

const demonstration = (): Plugin => ({
  name: 'adt-demonstration',
  enforce: 'pre',
  resolveId(id) {
    return FAUX[id as keyof typeof FAUX] ?? null;
  },
  transform(code) {
    const c = code
      .replace(/https:\/\/[a-z0-9]+\.supabase\.co/g, 'https://demonstration.invalid')
      .replace(/sb_publishable_[A-Za-z0-9_-]+/g, 'cle-de-demonstration');
    return c === code ? null : { code: c, map: null };
  },
  transformIndexHtml(html) {
    return html
      .replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="connect-src 'none'" />`)
      .replace(
        '<div id="root"></div>',
        `<p class="bandeau-demo">Démonstration · données fictives, rien n’est envoyé · connexion : dôme <b>405</b>, ID employé <b>ADT-2041</b></p>\n    <div id="root"></div>`,
      )
      .replace(
        '</head>',
        `<style>.bandeau-demo{margin:0;padding:8px 16px;background:#22201c;color:#fbf8f1;font:14px/1.4 system-ui,sans-serif;text-align:center}.bandeau-demo b{font-weight:700}</style>\n  </head>`,
      );
  },
});

// Un seul fichier : le JavaScript et la feuille de style sont écrits dans index.html.
const unSeulFichier = (): Plugin => ({
  name: 'adt-un-seul-fichier',
  enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const page = bundle['index.html'];
      if (!page || page.type !== 'asset') return;
      let html = String(page.source);
      for (const [nom, f] of Object.entries(bundle)) {
        const motif = nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (f.type === 'chunk') {
          html = html.replace(new RegExp(`<script[^>]*src="[^"]*${motif}"[^>]*></script>`), () => `<script type="module">${f.code.replace(/<\/script/gi, '<\\/script')}</script>`);
          delete bundle[nom];
        } else if (nom.endsWith('.css')) {
          html = html.replace(new RegExp(`<link[^>]*href="[^"]*${motif}"[^>]*>`), () => `<style>${String(f.source)}</style>`);
          delete bundle[nom];
        }
      }
      if (html.includes('pbxgnwbdzgmgtikdblie')) throw new Error("l'adresse de la vraie base est encore dans la démonstration : arrêt.");
      page.source = html;
    },
  },
  closeBundle() {
    const f = path.join(racine, 'dist', 'index.html');
    if (fs.existsSync(f) && /supabase\.co|generativelanguage|openrouter\.ai/.test(fs.readFileSync(f, 'utf8').replace(/https:\/\/demonstration\.invalid/g, ''))) {
      console.warn('Attention : une adresse de service externe reste dans dist/index.html (jamais appelée : connect-src none).');
    }
  },
});

export default defineConfig({
  root: racine,
  base: './',
  plugins: [demonstration(), react(), unSeulFichier()],
  define: {
    'process.env.API_KEY': JSON.stringify('demonstration'),
    'process.env.GEMINI_API_KEY': JSON.stringify('demonstration'),
  },
  resolve: { preserveSymlinks: true, alias: { '@': racine } },
  build: {
    outDir: path.join(racine, 'dist'),
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
