import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        // services/, types.ts et constants.tsx sont des liens vers l'entrée (logique inchangée par
        // construction) : les imports se résolvent depuis ce dossier, pas depuis entrees/.
        preserveSymlinks: true,
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
