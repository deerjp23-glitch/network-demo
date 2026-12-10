import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// RESOLVE_CONDITION_MODE: development（默认）| production | default（不注入，走 vitest 默认）
// 用于验证 R14a：跨包测试到底吃 src 还是 dist
const mode = process.env.RESOLVE_CONDITION_MODE ?? 'development';
const clientConditions = mode === 'production' ? ['module', 'browser', 'production'] : ['module', 'browser', 'development'];
const ssrConditions = mode === 'production' ? ['module', 'node', 'production'] : ['module', 'node', 'development'];

export default defineConfig({
  plugins: [react()],
  ...(mode === 'default'
    ? {}
    : {
        resolve: { conditions: clientConditions },
        ssr: { resolve: { conditions: ssrConditions } },
      }),
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
