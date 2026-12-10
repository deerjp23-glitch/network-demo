import { describe, expect, it } from 'vitest';
import { meta } from '../src/meta';
import { modules } from '../src/registry';
import { routes } from '../src/routes';
import { createMemoryStorage } from '@network-demo/shared';

describe('menu-config registry', () => {
  it('收集模块并生成路由', () => {
    expect(modules.map((module) => module.id)).toEqual(['basic']);
    expect(routes[0]?.path).toBe(`${meta.routePrefix}/basic`);
  });

  it('shared 可解析', () => {
    const storage = createMemoryStorage();
    storage.setItem('k', 'v');
    expect(storage.getItem('k')).toBe('v');
  });
});
