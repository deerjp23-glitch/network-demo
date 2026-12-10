import type { ComponentType } from 'react';

/** 模块元信息：纯数据，不许写 import() 或组件引用（R25） */
export interface ModuleConfig {
  /** 菜单内唯一；shell 内部 tabId = `${menuId}:${id}` */
  id: string;
  title: string;
  icon?: string;
  order: number;
  defShow?: boolean;
  permission?: string;
  closable?: boolean;
}

export type PageLoader = () => Promise<{ default: ComponentType }>;

export interface MenuModule extends ModuleConfig {
  load: PageLoader;
}

export interface MenuMeta {
  id: string;
  title: string;
  icon?: string;
  order: number;
  routePrefix: string;
  permission?: string;
}
