import { describe, expect, it } from 'vitest';
import { meta } from '../src/meta';
import { modules } from '../src/registry';
import { routes } from '../src/routes';

describe('menu-monitor registry', () => {
  it('按 order 收集全部模块', () => {
    expect(modules.map((module) => module.id)).toEqual(['traffic', 'devices']);
  });

  it('每个模块都有懒加载入口', async () => {
    for (const module of modules) {
      const page = await module.load();
      expect(typeof page.default).toBe('function');
    }
  });

  it('路由路径由菜单前缀 + 模块 id 组成', () => {
    expect(routes.map((route) => route.path)).toEqual([
      `${meta.routePrefix}/traffic`,
      `${meta.routePrefix}/devices`,
    ]);
  });

  // R14a：跨包依赖必须吃到组件源码（此时组件还没 build，dist 不存在）
  it('跨包组件解析到源码', async () => {
    const table = await import('react-v-table');
    const charts = await import('react-echarts-line');
    expect(table.VTable).toBeDefined();
    expect(charts.ReactECharts).toBeDefined();
  });
});
