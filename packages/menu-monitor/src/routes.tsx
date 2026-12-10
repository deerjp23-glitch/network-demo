import { lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import { meta } from './meta';
import { modules } from './registry';
import type { MenuModule } from './types';

export interface MenuRoute {
  /** 完整路径，如 /monitor/traffic */
  path: string;
  module: MenuModule;
  Component: LazyExoticComponent<ComponentType>;
}

export const routes: MenuRoute[] = modules.map((module) => ({
  path: `${meta.routePrefix}/${module.id}`,
  module,
  Component: lazy(module.load),
}));
