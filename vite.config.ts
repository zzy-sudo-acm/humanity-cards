import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'cards-data': [
            './src/data/cardsMath.ts',
            './src/data/cardsScience.ts',
            './src/data/cardsArts.ts',
            './src/data/cardsHistory.ts',
            './src/data/cardsRelics.ts',
            './src/data/cardsMoments.ts',
            './src/data/cardsAnomaly.ts',
          ],
        },
      },
    },
  },
});
