import type { ComponentType } from 'react';

/** 模块元信息：纯数据，不许写 import() 或组件引用（R25） */
export interface ModuleConfig {
  /** 菜单内唯一；shell 内部 tabId = `${menuId}:${id}` */
  id: string;
  title: string;
  icon?: string;
  /** 菜单内排序，小的在前 */
  order: number;
  /** 初始化即存在且不可关闭（对应 EditTabs 的 defShow） */
  defShow?: boolean;
  /** 权限码；无权限则菜单、路由、tab 都不出现 */
  permission?: string;
  /** 是否允许关闭，默认 true */
  closable?: boolean;
}

export type PageLoader = () => Promise<{ default: ComponentType }>;

export interface MenuModule extends ModuleConfig {
  /** 由 registry 按固定路径注入的懒加载入口 */
  load: PageLoader;
}

/** 菜单级元信息：只在增删整个菜单分组或调顺序时改（R26a） */
export interface MenuMeta {
  id: string;
  title: string;
  icon?: string;
  order: number;
  /** 路由前缀，如 /monitor */
  routePrefix: string;
  permission?: string;
}
