import { nanoid } from 'nanoid';
import type { KeyValueStorage, Pane, TabDefinition } from './types';

export function createPaneKey(): string {
  return nanoid();
}

/** 由 tabs 字典生成初始标签页：只取 defShow 的项，且不可关闭 */
export function buildInitialPanes(tabs: Record<string, TabDefinition>): Pane[] {
  return Object.entries(tabs)
    .filter(([, tab]) => tab.defShow)
    .map(([tabId, tab]) => ({
      ...tab,
      key: createPaneKey(),
      tabId,
      closable: false,
    }));
}

/**
 * 计算可见标签页。
 * 新增标签（isNewTab）与禁止隐藏（disabled）的标签始终可见。
 */
export function resolveVisiblePanes(panes: Pane[], visibleTabIds: string[] | null): Pane[] {
  if (!visibleTabIds) return panes;
  return panes.filter(
    (pane) => pane.isNewTab || pane.disabled || visibleTabIds.includes(pane.tabId),
  );
}

/** 激活项被隐藏或已不存在时，回落到第一个可见标签 */
export function resolveActiveKey(visiblePanes: Pane[], activeKey: string | null): string | null {
  if (activeKey && visiblePanes.some((pane) => pane.key === activeKey)) return activeKey;
  return visiblePanes[0]?.key ?? null;
}

/**
 * 删除标签后应激活谁。
 * - 删的不是当前激活项：保持当前激活项（若它仍可见）
 * - 删的是当前激活项：优先前一个可见标签，没有则后一个
 */
export function resolveNextActiveKey(
  panes: Pane[],
  visibleTabIds: string[] | null,
  removedKey: string,
  activeKey: string | null,
): string | null {
  const before = resolveVisiblePanes(panes, visibleTabIds);
  const after = before.filter((pane) => pane.key !== removedKey);
  const keepOrFallback = () =>
    activeKey && after.some((pane) => pane.key === activeKey) ? activeKey : (after[0]?.key ?? null);

  const index = before.findIndex((pane) => pane.key === removedKey);
  if (index === -1 || activeKey !== removedKey) return keepOrFallback();

  const previous = after[index - 1];
  const next = after[index];
  return (previous ?? next)?.key ?? null;
}

/** 解析持久化的可见性设置；非法或含空项时视为未设置 */
export function parseVisibleTabIds(raw: string | null): string[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    if (!parsed.every((item): item is string => typeof item === 'string' && item.length > 0)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function serializeVisibleTabIds(ids: string[]): string {
  return JSON.stringify(ids);
}

/** 未注入 storage 时使用的内存实现（SSR 安全） */
export function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}
