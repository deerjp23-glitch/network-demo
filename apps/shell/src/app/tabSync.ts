import type { EditTabsStore } from 'react-editable-tabs';
import { defaultPath, pathOfTabId, resolveTabByPath, tabDefs } from './menus';

export interface SyncResult {
  /** 需要跳转的兜底路径（未知路径时） */
  redirect?: string;
}

/**
 * URL → tab（R31）：确保目标 tab 可见并激活；没开过就新建一个可关闭的 pane。
 * 只改 store，不做跳转——跳转交给调用方，避免两个方向互相顶回去。
 */
export function syncTabFromPath(store: EditTabsStore, pathname: string): SyncResult {
  const hit = resolveTabByPath(pathname);
  if (!hit) return { redirect: defaultPath };

  const state = store.getState();
  // 被设置面板隐藏的 tab，点菜单时要重新显示，否则 EditTabs 会回落到别的 tab
  if (state.visibleTabIds && !state.visibleTabIds.includes(hit.tabId)) {
    state.setVisibleTabIds([...state.visibleTabIds, hit.tabId]);
  }

  if (!store.getState().activateByTabId(hit.tabId)) {
    const def = tabDefs[hit.tabId];
    if (def) store.getState().addPane({ ...def, isNewTab: true }, { tabId: hit.tabId });
  }
  return {};
}

/**
 * tab → URL（R31）：只有 activeKey 真的变了（用户点 tab / 关 tab）才返回要跳转的路径。
 * URL 变化触发的激活不算——那是上一条方向的事，返回 undefined 防止回跳。
 */
export function nextPathForActiveKey(
  store: EditTabsStore,
  prevActiveKey: string | null,
  activeKey: string | null,
  currentPath: string,
): string | undefined {
  if (activeKey === prevActiveKey) return undefined;
  const pane = store.getState().panes.find((item) => item.key === activeKey);
  const next = (pane ? pathOfTabId[pane.tabId] : undefined) ?? defaultPath;
  return next === currentPath ? undefined : next;
}
