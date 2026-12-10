import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { useShallow } from 'zustand/react/shallow';
import {
  buildInitialPanes,
  createMemoryStorage,
  createPaneKey,
  parseVisibleTabIds,
  resolveNextActiveKey,
  serializeVisibleTabIds,
} from './pure';
import type { EditTabsState, KeyValueStorage, Pane, ShareInfo, TabDefinition } from './types';

export interface NewPaneInput extends TabDefinition {
  /** 归属的 tabs 字典键；不传则视为独立新增标签 */
  tabId?: string;
  /** 标记为动态新增（始终可见、始终可关闭） */
  isNewTab?: boolean;
  /** 写入 paneDetail 的业务数据 */
  detail?: unknown;
}

export interface AddPaneOptions {
  tabId?: string;
  shareInfo?: ShareInfo;
}

export interface EditTabsActions {
  /** 新增标签并激活它，返回新标签的 key */
  addPane(pane: NewPaneInput, options?: AddPaneOptions): string;
  /** 关闭标签，并按规则决定新的激活项 */
  removePane(key: string): void;
  /** 激活指定 key 的标签（不存在则忽略） */
  setActiveKey(key: string): void;
  /** 按 tabId 激活第一个匹配的标签（取代旧的 handleActiveKey） */
  activateByTabId(tabId: string): boolean;
  /** 清空共享信息 */
  clearShareInfo(): void;
  /** 设置可见标签集合，并持久化 */
  setVisibleTabIds(ids: string[] | null): void;
  /** 替换 tabs 定义并重建标签页（保留可见性设置） */
  setTabs(tabs: Record<string, TabDefinition>): void;
  /** 回到初始标签页（保留可见性设置） */
  reset(): void;
}

export interface EditTabsStoreState extends EditTabsState, EditTabsActions {
  tabs: Record<string, TabDefinition>;
}

export type EditTabsStore = StoreApi<EditTabsStoreState>;

export interface CreateEditTabsStoreOptions {
  tabs: Record<string, TabDefinition>;
  /** 持久化接口；不传则使用内存实现 */
  storage?: KeyValueStorage;
  /** 持久化键，用于保存标签显示设置 */
  storageKey?: string;
}

function createInitialState(
  tabs: Record<string, TabDefinition>,
  storage: KeyValueStorage,
  storageKey: string,
): EditTabsState & { tabs: Record<string, TabDefinition> } {
  const panes = buildInitialPanes(tabs);
  return {
    tabs,
    panes,
    activeKey: panes[0]?.key ?? null,
    shareInfo: null,
    visibleTabIds: parseVisibleTabIds(storage.getItem(storageKey)),
  };
}

export function createEditTabsStore(options: CreateEditTabsStoreOptions): EditTabsStore {
  const { tabs, storage = createMemoryStorage(), storageKey = 'edit-tabs' } = options;

  return createStore<EditTabsStoreState>()((set, get) => ({
    ...createInitialState(tabs, storage, storageKey),

    addPane: (input, addOptions) => {
      const pane: Pane = {
        ...input,
        key: createPaneKey(),
        tabId: addOptions?.tabId ?? input.tabId ?? '',
        closable: !input.defShow || input.isNewTab === true,
        isNewTab: input.isNewTab,
        paneDetail: input.detail,
      };
      set((state) => ({
        panes: [...state.panes, pane],
        activeKey: pane.key,
        shareInfo: addOptions?.shareInfo ?? null,
      }));
      return pane.key;
    },

    removePane: (key) => {
      set((state) => ({
        panes: state.panes.filter((pane) => pane.key !== key),
        activeKey: resolveNextActiveKey(state.panes, state.visibleTabIds, key, state.activeKey),
      }));
    },

    setActiveKey: (key) => {
      if (!get().panes.some((pane) => pane.key === key)) return;
      set({ activeKey: key });
    },

    activateByTabId: (tabId) => {
      const target = get().panes.find((pane) => pane.tabId === tabId);
      if (!target) return false;
      set({ activeKey: target.key });
      return true;
    },

    clearShareInfo: () => set({ shareInfo: null }),

    setVisibleTabIds: (ids) => {
      set({ visibleTabIds: ids });
      // null 表示“未设置”，写成空串以便下次加载回到默认（按 defShow 展示）
      storage.setItem(storageKey, ids ? serializeVisibleTabIds(ids) : '');
    },

    setTabs: (nextTabs) => {
      set((state) => {
        const panes = buildInitialPanes(nextTabs);
        return {
          tabs: nextTabs,
          panes,
          activeKey: panes[0]?.key ?? null,
          shareInfo: null,
          visibleTabIds: state.visibleTabIds,
        };
      });
    },

    reset: () => {
      set((state) => {
        const panes = buildInitialPanes(state.tabs);
        return { panes, activeKey: panes[0]?.key ?? null, shareInfo: null };
      });
    },
  }));
}

/** 订阅 store；选择器返回对象/数组时自动做浅比较 */
export function useEditTabsStore<T>(store: EditTabsStore, selector: (state: EditTabsStoreState) => T): T {
  return useStore(store, useShallow(selector));
}
