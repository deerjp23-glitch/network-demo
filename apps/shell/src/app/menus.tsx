import { Suspense } from 'react';
import type { ReactElement } from 'react';
import type { TabDefinition } from 'react-editable-tabs';
import { meta as configMeta, routes as configRoutes } from '@network-demo/menu-config';
import { meta as monitorMeta, routes as monitorRoutes } from '@network-demo/menu-monitor';
import type { MenuMeta, MenuRoute } from '@network-demo/menu-monitor';
import { canAccess } from './auth';

export interface AppMenu {
  meta: MenuMeta;
  routes: MenuRoute[];
}

const allMenus: AppMenu[] = [
  { meta: monitorMeta, routes: monitorRoutes },
  { meta: configMeta, routes: configRoutes },
];

/** 菜单、路由、tabs 字典同源：权限只在这里过滤一次（R29） */
export const menus: AppMenu[] = allMenus
  .filter((menu) => canAccess(menu.meta.permission))
  .map((menu) => ({
    ...menu,
    routes: menu.routes.filter((route) => canAccess(route.module.permission)),
  }))
  .filter((menu) => menu.routes.length > 0)
  .sort((a, b) => a.meta.order - b.meta.order);

export const tabIdOf = (menuId: string, moduleId: string) => `${menuId}:${moduleId}`;

const fallback = <p style={{ padding: 16 }}>加载中…</p>;

export const tabDefs: Record<string, TabDefinition> = {};
export const pathOfTabId: Record<string, string> = {};

for (const menu of menus) {
  for (const route of menu.routes) {
    const tabId = tabIdOf(menu.meta.id, route.module.id);
    const Component = route.Component;
    const content: ReactElement = (
      <Suspense fallback={fallback}>
        <Component />
      </Suspense>
    );
    tabDefs[tabId] = { title: route.module.title, defShow: route.module.defShow, content };
    pathOfTabId[tabId] = route.path;
  }
}

export function resolveTabByPath(pathname: string): { tabId: string; path: string } | undefined {
  for (const menu of menus) {
    for (const route of menu.routes) {
      if (route.path === pathname) {
        return { tabId: tabIdOf(menu.meta.id, route.module.id), path: route.path };
      }
    }
  }
  return undefined;
}

/** 兜底路径：第一个菜单里 defShow 的模块（R32） */
export const defaultPath: string = (() => {
  for (const menu of menus) {
    const first = menu.routes.find((route) => route.module.defShow) ?? menu.routes[0];
    if (first) return first.path;
  }
  return '/';
})();
