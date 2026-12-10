import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const deps = [
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
];
// R16b：ag-grid 保持打包进 dist，宿主不用装
const bundled = new Set(['ag-grid-community', 'ag-grid-react']);
const externalDeps = deps.filter((d) => !bundled.has(d));
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const external = [
  ...externalDeps,
  ...externalDeps.map((d) => new RegExp(`^${esc(d)}($|/)`)),
];

export default defineConfig({
  plugins: [react()],
  server: { port: 5103, strictPort: true },
  resolve: {
    alias: {
      'react-v-table': fileURLToPath(new URL('./src/index.ts', import.meta.url)),
    },
  },
  build: {
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'index', cssFileName: 'style' },
    sourcemap: true,
    emptyOutDir: true,
    rollupOptions: { external },
  },
});
