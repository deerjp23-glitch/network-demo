import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import {
  buildInitialPanes,
  createMemoryStorage,
  parseVisibleTabIds,
  resolveActiveKey,
  resolveNextActiveKey,
  resolveVisiblePanes,
  serializeVisibleTabIds,
} from '../src/pure';
import type { Pane, TabDefinition } from '../src/types';

const el = () => createElement('div');

const tabs: Record<string, TabDefinition> = {
  tab1: { title: '测试tab1', defShow: true, content: el(), disabled: true },
  tab2: { title: '测试tab2', defShow: true, content: el() },
  tab3: { title: '测试tab3', defShow: false, content: el() },
};

function pane(overrides: Partial<Pane> & { key: string; tabId: string }): Pane {
  return { title: overrides.key, content: el(), closable: true, ...overrides };
}

describe('buildInitialPanes', () => {
  it('只取 defShow 的标签，且都不可关闭', () => {
    const panes = buildInitialPanes(tabs);
    expect(panes.map((item) => item.tabId)).toEqual(['tab1', 'tab2']);
    expect(panes.every((item) => item.closable === false)).toBe(true);
  });

  it('key 唯一，且不修改传入的 tabs', () => {
    const snapshot = JSON.stringify(Object.keys(tabs));
    const panes = buildInitialPanes(tabs);
    expect(new Set(panes.map((item) => item.key)).size).toBe(panes.length);
    expect(JSON.stringify(Object.keys(tabs))).toBe(snapshot);
    expect(tabs.tab1).not.toHaveProperty('key');
  });

  it('空 tabs 得到空数组', () => {
    expect(buildInitialPanes({})).toEqual([]);
  });
});

describe('resolveVisiblePanes', () => {
  const panes = [
    pane({ key: 'a', tabId: 'tab1', disabled: true }),
    pane({ key: 'b', tabId: 'tab2' }),
    pane({ key: 'c', tabId: 'tab3', isNewTab: true }),
  ];

  it('未设置时返回全部（同一引用）', () => {
    expect(resolveVisiblePanes(panes, null)).toBe(panes);
  });

  it('按 tabId 过滤，但新增标签与禁止隐藏的标签始终可见', () => {
    expect(resolveVisiblePanes(panes, ['tab2']).map((item) => item.key)).toEqual(['a', 'b', 'c']);
    expect(resolveVisiblePanes(panes, []).map((item) => item.key)).toEqual(['a', 'c']);
  });
});

describe('resolveActiveKey', () => {
  const panes = [pane({ key: 'a', tabId: 'x' }), pane({ key: 'b', tabId: 'y' })];

  it('激活项仍可见时保持不变', () => {
    expect(resolveActiveKey(panes, 'b')).toBe('b');
  });

  it('激活项不可见时回落到第一个', () => {
    expect(resolveActiveKey(panes, 'zzz')).toBe('a');
  });

  it('没有可见标签时为 null', () => {
    expect(resolveActiveKey([], 'a')).toBeNull();
    expect(resolveActiveKey(panes, null)).toBe('a');
  });
});

describe('resolveNextActiveKey', () => {
  const panes = [
    pane({ key: 'a', tabId: 'x' }),
    pane({ key: 'b', tabId: 'y' }),
    pane({ key: 'c', tabId: 'z' }),
  ];

  it('删的不是激活项时保持激活项', () => {
    expect(resolveNextActiveKey(panes, null, 'a', 'c')).toBe('c');
  });

  it('删的是激活项时切到前一个', () => {
    expect(resolveNextActiveKey(panes, null, 'c', 'c')).toBe('b');
  });

  it('删的是第一个激活项时切到后一个（不再出现 undefined）', () => {
    expect(resolveNextActiveKey(panes, null, 'a', 'a')).toBe('b');
  });

  it('删掉最后一个标签时为 null', () => {
    expect(resolveNextActiveKey([panes[0]], null, 'a', 'a')).toBeNull();
  });

  it('删的是隐藏标签时保持激活项', () => {
    expect(resolveNextActiveKey(panes, ['x', 'y'], 'c', 'b')).toBe('b');
  });

  it('邻居只在可见标签中挑选', () => {
    // b 被隐藏，删掉激活项 c 时应落到 a
    expect(resolveNextActiveKey(panes, ['x', 'z'], 'c', 'c')).toBe('a');
  });
});

describe('可见性持久化编解码', () => {
  it('往返一致', () => {
    expect(parseVisibleTabIds(serializeVisibleTabIds(['a', 'b']))).toEqual(['a', 'b']);
  });

  it('空串、未设置、非法 JSON、非数组、含空项都视为未设置', () => {
    expect(parseVisibleTabIds(null)).toBeNull();
    expect(parseVisibleTabIds('')).toBeNull();
    expect(parseVisibleTabIds('{')).toBeNull();
    expect(parseVisibleTabIds('{"a":1}')).toBeNull();
    expect(parseVisibleTabIds('["a",""]')).toBeNull();
    expect(parseVisibleTabIds('[1,2]')).toBeNull();
  });
});

describe('createMemoryStorage', () => {
  it('读写正常，未写入返回 null', () => {
    const storage = createMemoryStorage();
    expect(storage.getItem('k')).toBeNull();
    storage.setItem('k', 'v');
    expect(storage.getItem('k')).toBe('v');
  });
});
