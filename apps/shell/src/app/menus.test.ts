import { describe, expect, it } from 'vitest';
import { defaultPath, menus, pathOfTabId, resolveTabByPath, tabDefs, tabIdOf } from './menus';

describe('shell 菜单 / 路由 / tabs 同源', () => {
  it('菜单按 order 排序', () => {
    expect(menus.map((menu) => menu.meta.id)).toEqual(['monitor', 'config']);
  });

  it('每个路由都有对应的 tab 定义', () => {
    for (const menu of menus) {
      for (const route of menu.routes) {
        const tabId = tabIdOf(menu.meta.id, route.module.id);
        expect(tabDefs[tabId]?.title).toBe(route.module.title);
        expect(pathOfTabId[tabId]).toBe(route.path);
      }
    }
  });

  it('只有 defShow 的模块进入初始 pane', () => {
    const defShow = Object.values(tabDefs)
      .filter((tab) => tab.defShow)
      .map((tab) => tab.title);
    expect(defShow).toEqual(['流量趋势', '基础配置']);
  });

  it('未知路径不解析', () => {
    expect(resolveTabByPath('/nope')).toBeUndefined();
  });

  it('默认路径指向第一个 defShow 模块', () => {
    expect(defaultPath).toBe('/monitor/traffic');
  });
});
