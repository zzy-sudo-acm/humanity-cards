import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const UR_CRAFT_BOOTSTRAP_ID = 'virtual:ur-craft-bootstrap';
const UR_CRAFT_BOOTSTRAP_RESOLVED = `\0${UR_CRAFT_BOOTSTRAP_ID}`;

const UR_CRAFT_ENTRIES: ReadonlyArray<readonly [string, string]> = [
  ['ARISTOTLE_UR_CRAFT', '/src/cards/crafts/AristotleURCraft.tsx'],
  ['BACH_UR_CRAFT', '/src/cards/crafts/BachURCraft.tsx'],
  ['BUDDHA_UR_CRAFT', '/src/cards/crafts/BuddhaURCraft.tsx'],
  ['CONFUCIUS_UR_CRAFT', '/src/cards/crafts/ConfuciusURCraft.tsx'],
  ['DARWIN_UR_CRAFT', '/src/cards/crafts/DarwinURCraft.tsx'],
  ['DAVINCI_UR_CRAFT', '/src/cards/crafts/DaVinciURCraft.tsx'],
  ['EINSTEIN_UR_CRAFT', '/src/cards/crafts/EinsteinURCraft.tsx'],
  ['EUCLID_UR_CRAFT', '/src/cards/crafts/EuclidURCraft.tsx'],
  ['GENGHISKHAN_UR_CRAFT', '/src/cards/crafts/GenghisKhanURCraft.tsx'],
  ['GUTENBERG_UR_CRAFT', '/src/cards/crafts/GutenbergURCraft.tsx'],
  ['JESUS_UR_CRAFT', '/src/cards/crafts/JesusURCraft.tsx'],
  ['MARX_UR_CRAFT', '/src/cards/crafts/MarxURCraft.tsx'],
  ['MUHAMMAD_UR_CRAFT', '/src/cards/crafts/MuhammadURCraft.tsx'],
  ['NEWTON_UR_CRAFT', '/src/cards/crafts/NewtonURCraft.tsx'],
  ['PLATO_UR_CRAFT', '/src/cards/crafts/PlatoURCraft.tsx'],
  ['QINSHIHUANG_UR_CRAFT', '/src/cards/crafts/QinShiHuangURCraft.tsx'],
  ['SHAKESPEARE_UR_CRAFT', '/src/cards/crafts/ShakespeareURCraft.tsx'],
  ['TURING_UR_CRAFT', '/src/cards/crafts/TuringURCraft.tsx'],
];

/**
 * Keeps client builds dynamically code-split per UR craft while pre-populating
 * the synchronous registry for Node SSR verification scripts (`vite.ssrLoadModule`).
 */
function urCraftSsrBootstrapPlugin(): Plugin {
  return {
    name: 'ur-craft-ssr-bootstrap',
    resolveId(id) {
      if (id === UR_CRAFT_BOOTSTRAP_ID) return UR_CRAFT_BOOTSTRAP_RESOLVED;
      return null;
    },
    load(id, options) {
      if (id !== UR_CRAFT_BOOTSTRAP_RESOLVED) return null;
      if (!options?.ssr) {
        return 'export const INITIAL_UR_CRAFTS = {};';
      }
      const imports = UR_CRAFT_ENTRIES.map(
        ([sym, file]) => `import { ${sym} } from '${file}';`
      ).join('\n');
      const entries = UR_CRAFT_ENTRIES.map(([sym]) => `  [${sym}.id]: ${sym},`).join('\n');
      return `${imports}\nexport const INITIAL_UR_CRAFTS = {\n${entries}\n};\n`;
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [urCraftSsrBootstrapPlugin(), react(), tailwindcss()],
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) return 'vendor';
        },
      },
    },
  },
});
