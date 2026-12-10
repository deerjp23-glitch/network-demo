import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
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
  server: { port: 5101, strictPort: true },
  resolve: {
    alias: {
      // 自己的 playground 用包名导入时直接吃源码
      'react-editable-tabs': fileURLToPath(new URL('./src/index.ts', import.meta.url)),
    },
  },
  build: {
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'index', cssFileName: 'style' },
    sourcemap: true,
    emptyOutDir: true,
    rollupOptions: { external },
  },
});
