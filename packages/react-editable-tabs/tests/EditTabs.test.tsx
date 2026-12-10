import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EditTabs, type EditTabsProps } from '../src/EditTabs';
import { createEditTabsStore, type EditTabsStore } from '../src/store';
import type { KeyValueStorage, TabDefinition } from '../src/types';

const tabs: Record<string, TabDefinition> = {
  tab1: { title: '测试tab1', defShow: true, content: <div>测试tab1内容</div>, disabled: true },
  tab2: { title: '测试tab2', defShow: true, content: <div>测试tab2内容</div> },
  tab3: { title: '测试tab3', defShow: false, content: <div>测试tab3内容</div> },
};

function createStorage(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

function setup(props: Partial<EditTabsProps> = {}, storage?: KeyValueStorage) {
  const store = createEditTabsStore({ tabs, storage, storageKey: 'tabs-key' });
  const utils = render(<EditTabs store={store} {...props} />);
  return { store, ...utils };
}

function tabNames() {
  return screen.getAllByRole('tab').map((tab) => tab.textContent);
}

describe('渲染与无障碍语义', () => {
  it('渲染 tablist / tab / tabpanel，且只有激活面板可见', () => {
    setup();
    expect(screen.getByRole('tablist')).toBeInTheDocument();
    expect(tabNames()).toEqual(['测试tab1', '测试tab2']);
    expect(screen.getAllByRole('tabpanel')).toHaveLength(1);
    expect(screen.getByText('测试tab1内容')).toBeVisible();
    expect(screen.getByRole('tab', { name: /测试tab1/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /测试tab2/ })).toHaveAttribute('aria-selected', 'false');
  });

  it('不可关闭的标签没有关闭按钮', () => {
    setup();
    expect(screen.queryAllByRole('button', { name: /关闭/ })).toHaveLength(0);
  });

  it('默认保留非激活面板的 DOM，仅隐藏', () => {
    const { container } = setup();
    expect(container.querySelectorAll('[role="tabpanel"]')).toHaveLength(2);
    expect(screen.getByText('测试tab2内容')).not.toBeVisible();
  });

  it('destroyInactivePane 时卸载非激活面板', () => {
    const { container } = setup({ destroyInactivePane: true });
    expect(container.querySelectorAll('[role="tabpanel"]')).toHaveLength(1);
    expect(screen.queryByText('测试tab2内容')).toBeNull();
  });
});

describe('切换与回调', () => {
  it('点击标签切换激活项并更新 store', () => {
    const { store } = setup();
    fireEvent.click(screen.getByRole('tab', { name: /测试tab2/ }));
    expect(screen.getByText('测试tab2内容')).toBeVisible();
    expect(store.getState().activeKey).toBe(store.getState().panes[1].key);
  });

  it('重复点击激活项不触发 onBeforeChange', () => {
    const onBeforeChange = vi.fn();
    setup({ onBeforeChange });
    fireEvent.click(screen.getByRole('tab', { name: /测试tab1/ }));
    expect(onBeforeChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('tab', { name: /测试tab2/ }));
    expect(onBeforeChange).toHaveBeenCalledTimes(1);
    const [next, prev] = onBeforeChange.mock.calls[0];
    expect(next).toBe(screen.getByRole('tab', { name: /测试tab2/ }).id.split('-tab-')[1]);
    expect(prev).not.toBe(next);
  });

  it('键盘方向键 / Home / End 切换激活项', () => {
    const tablist = () => screen.getByRole('tablist');
    setup();
    fireEvent.keyDown(tablist(), { key: 'ArrowRight' });
    expect(screen.getByText('测试tab2内容')).toBeVisible();
    fireEvent.keyDown(tablist(), { key: 'ArrowLeft' });
    expect(screen.getByText('测试tab1内容')).toBeVisible();
    fireEvent.keyDown(tablist(), { key: 'End' });
    expect(screen.getByText('测试tab2内容')).toBeVisible();
    fireEvent.keyDown(tablist(), { key: 'Home' });
    expect(screen.getByText('测试tab1内容')).toBeVisible();
    fireEvent.keyDown(tablist(), { key: 'a' });
    expect(screen.getByText('测试tab1内容')).toBeVisible();
  });
});

describe('关闭与新建', () => {
  it('关闭新增标签：移除并回落到前一个，不残留激活项', () => {
    const { store } = setup();
    act(() => {
      store.getState().addPane({ ...tabs.tab3, isNewTab: true }, { tabId: 'tab3' });
    });
    expect(tabNames()).toEqual(['测试tab1', '测试tab2', '测试tab3']);
    expect(screen.getByText('测试tab3内容')).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: '关闭 测试tab3' }));
    expect(tabNames()).toEqual(['测试tab1', '测试tab2']);
    expect(store.getState().activeKey).toBe(store.getState().panes[1].key);
    expect(screen.getByText('测试tab2内容')).toBeVisible();
  });

  it('关闭非激活标签不影响当前激活项', () => {
    const { store } = setup();
    act(() => {
      store.getState().addPane({ ...tabs.tab3, isNewTab: true }, { tabId: 'tab3' });
    });
    fireEvent.click(screen.getByRole('tab', { name: /测试tab1/ }));
    fireEvent.click(screen.getByRole('button', { name: '关闭 测试tab3' }));
    expect(screen.getByText('测试tab1内容')).toBeVisible();
    expect(store.getState().panes).toHaveLength(2);
  });

  it('关闭标签后焦点回到激活标签，可继续键盘导航', () => {
    const { store } = setup();
    act(() => {
      store.getState().addPane({ ...tabs.tab3, isNewTab: true }, { tabId: 'tab3' });
    });
    screen.getByRole('button', { name: '关闭 测试tab3' }).focus();
    fireEvent.click(screen.getByRole('button', { name: '关闭 测试tab3' }));
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: /测试tab2/ }));
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowLeft' });
    expect(screen.getByText('测试tab1内容')).toBeVisible();
  });

  it('addable 显示 ➕ 并回调 onAdd', () => {
    const onAdd = vi.fn();
    setup({ addable: true, onAdd });
    fireEvent.click(screen.getByRole('button', { name: '新建标签页' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('不传 addable 时没有 ➕', () => {
    setup();
    expect(screen.queryByRole('button', { name: '新建标签页' })).toBeNull();
  });
});

describe('可见性过滤', () => {
  it('隐藏的标签不渲染，激活项被隐藏时回落到第一个可见标签', () => {
    const { store } = setup();
    fireEvent.click(screen.getByRole('tab', { name: /测试tab2/ }));
    act(() => {
      store.getState().setVisibleTabIds(['tab1']);
    });
    expect(tabNames()).toEqual(['测试tab1']);
    expect(screen.getByText('测试tab1内容')).toBeVisible();
  });

  it('渲染期间不再触发 dispatch（隐藏激活项不产生状态写入）', () => {
    const { store } = setup();
    const listener = vi.fn();
    store.subscribe(listener);
    act(() => {
      store.getState().setVisibleTabIds(['tab1']);
    });
    listener.mockClear();
    fireEvent.click(screen.getByRole('tab', { name: /测试tab1/ }));
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('标签显示设置面板', () => {
  it('切换勾选会隐藏标签并持久化', () => {
    const storage = createStorage();
    setup({ showSettingTool: true }, storage);
    fireEvent.click(screen.getByRole('button', { name: '标签显示设置' }));
    expect(screen.getByRole('dialog', { name: '标签显示设置' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('checkbox', { name: '测试tab2' }));
    expect(tabNames()).toEqual(['测试tab1']);
    expect(storage.data.get('tabs-key')).toBe(JSON.stringify(['tab1']));
  });

  it('禁止隐藏的标签始终勾选且不可操作', () => {
    setup({ showSettingTool: true });
    fireEvent.click(screen.getByRole('button', { name: '标签显示设置' }));
    const tab1Box = screen.getByRole('checkbox', { name: '测试tab1' });
    expect(tab1Box).toBeChecked();
    expect(tab1Box).toBeDisabled();
  });

  it('半选时点“全部选中”全选，全选后点“全部取消”只剩禁止隐藏的标签', () => {
    setup({ showSettingTool: true });
    fireEvent.click(screen.getByRole('button', { name: '标签显示设置' }));
    const all = () => screen.getByRole('checkbox', { name: /全部/ });
    expect(screen.getByText('全部选中')).toBeInTheDocument();

    // 半选 → 全选（测试tab3 defShow 为 false，本就没有标签页，标签栏不变）
    fireEvent.click(all());
    expect(tabNames()).toEqual(['测试tab1', '测试tab2']);
    expect(screen.getByText('全部取消')).toBeInTheDocument();

    // 全选 → 全部取消，只保留禁止隐藏的标签
    fireEvent.click(all());
    expect(tabNames()).toEqual(['测试tab1']);
  });

  it('Escape 与外部点击可关闭面板', () => {
    setup({ showSettingTool: true });
    fireEvent.click(screen.getByRole('button', { name: '标签显示设置' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '标签显示设置' }));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('卸载时移除全局监听', () => {
    const { unmount } = setup({ showSettingTool: true });
    fireEvent.click(screen.getByRole('button', { name: '标签显示设置' }));
    const removeSpy = vi.spyOn(document, 'removeEventListener');
    unmount();
    const events = removeSpy.mock.calls.map((call) => call[0]);
    expect(events).toContain('pointerdown');
    expect(events).toContain('keydown');
    removeSpy.mockRestore();
  });
});

describe('外部 store 驱动', () => {
  it('组件外调用 store 即可新增并激活标签', () => {
    const { store } = setup();
    act(() => {
      store.getState().addPane({ ...tabs.tab3, isNewTab: true, detail: { id: 7 } }, { tabId: 'tab3' });
    });
    expect(screen.getByText('测试tab3内容')).toBeVisible();
    expect(store.getState().panes.at(-1)?.paneDetail).toEqual({ id: 7 });
  });

  it('store 为空时不渲染标签', () => {
    const store: EditTabsStore = createEditTabsStore({ tabs: {} });
    render(<EditTabs store={store} />);
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
  });
});
