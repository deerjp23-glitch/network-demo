import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createEditTabsStore } from '../src/store';
import type { KeyValueStorage, TabDefinition } from '../src/types';

const el = () => createElement('div');

const tabs: Record<string, TabDefinition> = {
  tab1: { title: '测试tab1', defShow: true, content: el(), disabled: true },
  tab2: { title: '测试tab2', defShow: true, content: el() },
  tab3: { title: '测试tab3', defShow: false, content: el() },
};

function createStorage(initial: Record<string, string> = {}): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

describe('createEditTabsStore 初始状态', () => {
  it('按 defShow 生成标签并激活第一个', () => {
    const store = createEditTabsStore({ tabs });
    const state = store.getState();
    expect(state.panes.map((pane) => pane.tabId)).toEqual(['tab1', 'tab2']);
    expect(state.activeKey).toBe(state.panes[0].key);
    expect(state.shareInfo).toBeNull();
    expect(state.visibleTabIds).toBeNull();
  });

  it('从注入的 storage 读取可见性设置', () => {
    const storage = createStorage({ 'my-key': JSON.stringify(['tab2']) });
    const store = createEditTabsStore({ tabs, storage, storageKey: 'my-key' });
    expect(store.getState().visibleTabIds).toEqual(['tab2']);
  });

  it('没有可展示标签时 activeKey 为 null', () => {
    const store = createEditTabsStore({ tabs: {} });
    expect(store.getState().activeKey).toBeNull();
  });
});

describe('addPane', () => {
  it('追加、激活并写入 shareInfo', () => {
    const store = createEditTabsStore({ tabs });
    const key = store.getState().addPane(
      { ...tabs.tab3, isNewTab: true, detail: { id: 1 } },
      { tabId: 'tab3', shareInfo: { filter: 'x' } },
    );
    const state = store.getState();
    expect(state.panes).toHaveLength(3);
    expect(state.activeKey).toBe(key);
    expect(state.shareInfo).toEqual({ filter: 'x' });
    const added = state.panes[2];
    expect(added.tabId).toBe('tab3');
    expect(added.isNewTab).toBe(true);
    expect(added.closable).toBe(true);
    expect(added.paneDetail).toEqual({ id: 1 });
  });

  it('不传 shareInfo 时置空', () => {
    const store = createEditTabsStore({ tabs });
    store.getState().addPane({ ...tabs.tab3, isNewTab: true });
    expect(store.getState().shareInfo).toBeNull();
  });

  it('defShow 的标签不标记新增时不可关闭', () => {
    const store = createEditTabsStore({ tabs });
    store.getState().addPane({ ...tabs.tab1, tabId: 'tab1' });
    expect(store.getState().panes[2].closable).toBe(false);
  });
});

describe('removePane / setActiveKey / activateByTabId', () => {
  it('关闭激活项后切到前一个', () => {
    const store = createEditTabsStore({ tabs });
    const [, second] = store.getState().panes;
    store.getState().setActiveKey(second.key);
    store.getState().removePane(second.key);
    const state = store.getState();
    expect(state.panes).toHaveLength(1);
    expect(state.activeKey).toBe(state.panes[0].key);
  });

  it('关闭非激活项不影响激活项', () => {
    const store = createEditTabsStore({ tabs });
    const [first, second] = store.getState().panes;
    store.getState().setActiveKey(second.key);
    store.getState().removePane(first.key);
    expect(store.getState().activeKey).toBe(second.key);
  });

  it('setActiveKey 忽略不存在的 key', () => {
    const store = createEditTabsStore({ tabs });
    const before = store.getState().activeKey;
    store.getState().setActiveKey('nope');
    expect(store.getState().activeKey).toBe(before);
  });

  it('activateByTabId 命中返回 true 并激活，未命中返回 false', () => {
    const store = createEditTabsStore({ tabs });
    expect(store.getState().activateByTabId('tab2')).toBe(true);
    expect(store.getState().activeKey).toBe(store.getState().panes[1].key);
    expect(store.getState().activateByTabId('tab3')).toBe(false);
  });
});

describe('shareInfo / 可见性持久化 / reset / setTabs', () => {
  it('clearShareInfo 清空', () => {
    const store = createEditTabsStore({ tabs });
    store.getState().addPane({ ...tabs.tab3, isNewTab: true }, { shareInfo: { a: 1 } });
    store.getState().clearShareInfo();
    expect(store.getState().shareInfo).toBeNull();
  });

  it('setVisibleTabIds 写入注入的 storage', () => {
    const storage = createStorage();
    const store = createEditTabsStore({ tabs, storage, storageKey: 'k' });
    store.getState().setVisibleTabIds(['tab2']);
    expect(store.getState().visibleTabIds).toEqual(['tab2']);
    expect(storage.data.get('k')).toBe(JSON.stringify(['tab2']));
  });

  it('setVisibleTabIds(null) 持久化为空串，下次加载回到未设置', () => {
    const storage = createStorage();
    const store = createEditTabsStore({ tabs, storage, storageKey: 'k' });
    store.getState().setVisibleTabIds(['tab2']);
    store.getState().setVisibleTabIds(null);
    expect(storage.data.get('k')).toBe('');
    const reloaded = createEditTabsStore({ tabs, storage, storageKey: 'k' });
    expect(reloaded.getState().visibleTabIds).toBeNull();
  });

  it('reset 重建标签但保留可见性设置', () => {
    const store = createEditTabsStore({ tabs });
    store.getState().addPane({ ...tabs.tab3, isNewTab: true });
    store.getState().setVisibleTabIds(['tab2']);
    const oldKey = store.getState().panes[0].key;
    store.getState().reset();
    const state = store.getState();
    expect(state.panes).toHaveLength(2);
    expect(state.panes[0].key).not.toBe(oldKey);
    expect(state.visibleTabIds).toEqual(['tab2']);
  });

  it('setTabs 替换定义并重建标签', () => {
    const store = createEditTabsStore({ tabs });
    store.getState().setTabs({ only: { title: '唯一', defShow: true, content: el() } });
    const state = store.getState();
    expect(Object.keys(state.tabs)).toEqual(['only']);
    expect(state.panes.map((pane) => pane.tabId)).toEqual(['only']);
    expect(state.activeKey).toBe(state.panes[0].key);
  });

  it('可在 React 之外订阅', () => {
    const store = createEditTabsStore({ tabs });
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.getState().clearShareInfo();
    expect(listener).toHaveBeenCalled();
    unsubscribe();
    store.getState().clearShareInfo();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
