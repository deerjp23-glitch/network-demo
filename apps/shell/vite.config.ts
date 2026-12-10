import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// shell 是应用构建：不 external，菜单与组件都打进自己的产物（R16a）
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  resolve: {
    // 这些库必须全仓单实例
    dedupe: ['react', 'react-dom', 'zustand', 'echarts'],
  },
  build: { outDir: 'dist', emptyOutDir: true, sourcemap: true },
});
