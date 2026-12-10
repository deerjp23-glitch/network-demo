import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('生产入口的注册副作用', () => {
  it('将含注册代码的构建入口标记为有副作用', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    for (const entry of ["./dist/index.js","./dist/index.cjs"]) {
      expect(pkg.sideEffects).toContain(entry);
    }
  });
});
