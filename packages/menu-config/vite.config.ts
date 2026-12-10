import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const deps = [
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
];
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const external = [...deps, ...deps.map((d) => new RegExp(`^${esc(d)}($|/)`))];

export default defineConfig({
  plugins: [react()],
  server: { port: 5182, strictPort: true },
  build: {
    lib: { entry: 'src/index.tsx', formats: ['es'], fileName: 'index' },
    sourcemap: true,
    emptyOutDir: true,
    rollupOptions: { external },
  },
});
