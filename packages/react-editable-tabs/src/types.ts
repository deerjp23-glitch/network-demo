import type { ReactElement } from 'react';

/** 标签定义：宿主提供的 tabs 字典里每一项 */
export interface TabDefinition {
  title: string;
  /** 默认展示。为 true 时初始化即存在，且不可关闭 */
  defShow?: boolean;
  content: ReactElement;
  /** 设置面板中禁止隐藏（始终可见） */
  disabled?: boolean;
}

/** 运行时标签页 */
export interface Pane extends TabDefinition {
  /** 唯一 key（nanoid） */
  key: string;
  /** 所属 tabs 字典的键，用于设置面板的显示/隐藏匹配 */
  tabId: string;
  /** 是否可关闭 */
  closable: boolean;
  /** 由 addPane 动态新增的标签 */
  isNewTab?: boolean;
  /** 透传给内容的业务数据 */
  paneDetail?: unknown;
}

export type ShareInfo = Record<string, unknown> | null;

export interface EditTabsState {
  panes: Pane[];
  activeKey: string | null;
  shareInfo: ShareInfo;
  /** null 表示未设置，按 defShow 展示；非 null 时按此列表过滤 */
  visibleTabIds: string[] | null;
}

/** 由外部注入的持久化接口；模块加载期不访问 window / localStorage */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
