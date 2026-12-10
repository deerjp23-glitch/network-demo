import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import type * as EditTabsPackage from 'react-editable-tabs';

// EditTabs 换成空壳：只验证菜单 / URL / store 的联动，不在 jsdom 里渲染 echarts、ag-grid
vi.mock('react-editable-tabs', async () => {
  const actual = await vi.importActual<typeof EditTabsPackage>('react-editable-tabs');
  return { ...actual, EditTabs: () => null };
});

import App from './App';
import { tabStore } from './app/tabs';

function LocationProbe() {
  const location = useLocation();
  return <span data-testid="pathname">{location.pathname}</span>;
}

const renderApp = (initialPath = '/monitor/traffic') =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <App />
      <LocationProbe />
    </MemoryRouter>,
  );

describe('菜单跳转', () => {
  beforeEach(() => {
    window.localStorage.clear();
    tabStore.getState().reset();
  });

  it('点击菜单后 URL 与激活 tab 都切过去，不会弹回上一个 tab', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: '设备列表' }));
    expect(screen.getByTestId('pathname').textContent).toBe('/monitor/devices');
    const state = tabStore.getState();
    const pane = state.panes.find((item) => item.tabId === 'monitor:devices');
    expect(state.activeKey).toBe(pane?.key);
  });

  it('来回切菜单都不弹回', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: '设备列表' }));
    fireEvent.click(screen.getByRole('button', { name: '基础配置' }));
    expect(screen.getByTestId('pathname').textContent).toBe('/config/basic');
    fireEvent.click(screen.getByRole('button', { name: '流量趋势' }));
    expect(screen.getByTestId('pathname').textContent).toBe('/monitor/traffic');
  });

  it('未知路径重定向到默认模块', () => {
    renderApp('/nope');
    expect(screen.getByTestId('pathname').textContent).toBe('/monitor/traffic');
  });
});
