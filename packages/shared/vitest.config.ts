import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { conditions: ['module', 'browser', 'development'] },
  ssr: { resolve: { conditions: ['module', 'node', 'development'] } },
  test: {
    environment: 'node',
    globals: true,
    include: ['src/**/*.test.ts'],
  },
});
