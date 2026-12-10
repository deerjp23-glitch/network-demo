import { describe, expect, it } from 'vitest';
import { createEditTabsStore } from 'react-editable-tabs';
import { createMemoryStorage } from '@network-demo/shared';
import { defaultPath, tabDefs } from './menus';
import { nextPathForActiveKey, syncTabFromPath } from './tabSync';

const makeStore = () =>
  createEditTabsStore({ tabs: tabDefs, storage: createMemoryStorage(), storageKey: 'test' });

describe('URL → tab', () => {
  it('未知路径返回兜底路径', () => {
    expect(syncTabFromPath(makeStore(), '/nope')).toEqual({ redirect: defaultPath });
  });

  it('已存在的 tab 只激活，不新增 pane', () => {
    const store = makeStore();
    const before = store.getState().panes.length;
    syncTabFromPath(store, '/monitor/traffic');
    expect(store.getState().panes.length).toBe(before);
  });

  it('没开过的模块新增 pane 并激活', () => {
    const store = makeStore();
    syncTabFromPath(store, '/monitor/devices');
    const state = store.getState();
    const pane = state.panes.find((item) => item.tabId === 'monitor:devices');
    expect(pane).toBeDefined();
    expect(state.activeKey).toBe(pane?.key);
  });

  it('被隐藏的 tab 点菜单后重新可见', () => {
    const store = makeStore();
    store.getState().setVisibleTabIds(['monitor:basic']);
    syncTabFromPath(store, '/monitor/traffic');
    expect(store.getState().visibleTabIds).toContain('monitor:traffic');
  });
});

describe('tab → URL', () => {
  it('activeKey 没变时不跳转（这就是菜单点击被弹回去的原因）', () => {
    const store = makeStore();
    const key = store.getState().activeKey;
    expect(nextPathForActiveKey(store, key, key, '/monitor/devices')).toBeUndefined();
  });

  it('用户切 tab 后返回新路径', () => {
    const store = makeStore();
    const trafficKey = store.getState().activeKey;
    syncTabFromPath(store, '/monitor/devices');
    const devicesKey = store.getState().activeKey;
    expect(nextPathForActiveKey(store, devicesKey, trafficKey, '/monitor/devices')).toBe(
      '/monitor/traffic',
    );
  });

  it('路径已一致时不跳转', () => {
    const store = makeStore();
    const key = store.getState().activeKey;
    expect(nextPathForActiveKey(store, null, key, '/monitor/traffic')).toBeUndefined();
  });

  it('关到空时回到兜底路径', () => {
    const store = makeStore();
    const key = store.getState().activeKey;
    expect(nextPathForActiveKey(store, key, null, '/monitor/devices')).toBe(defaultPath);
  });
});
