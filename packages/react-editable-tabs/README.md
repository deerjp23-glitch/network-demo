# react-editable-tabs

可编辑标签页组件：自写 Tabs + 标签显示设置面板，**零 UI 框架依赖**（不依赖 antd）。

- 状态用 zustand store 管理，可在 React 组件外读写
- 现代扁平化外观，标签为圆角矩形（Finder 风格），配色与尺寸走 CSS 变量
- 支持可关闭标签、➕ 新建标签、标签显示设置（可持久化）、键盘导航与 ARIA 语义

## 安装

```bash
pnpm add react-editable-tabs
```

peer 依赖：`react ^19`、`react-dom ^19`。

## 最小用法

```tsx
import { useMemo } from 'react';
import { createEditTabsStore, EditTabs } from 'react-editable-tabs';
import 'react-editable-tabs/style.css';

const tabs = {
  tab1: { title: '测试tab1', defShow: true, content: <Tab1 />, disabled: true },
  tab2: { title: '测试tab2', defShow: true, content: <Tab2 /> },
  tab3: { title: '测试tab3', defShow: false, content: <Tab3 /> },
};

export function Page() {
  const store = useMemo(
    () =>
      createEditTabsStore({
        tabs,
        storage: window.localStorage, // 可选；不传则用内存实现
        storageKey: 'demo-tabs',
      }),
    [],
  );

  return (
    <EditTabs
      store={store}
      showSettingTool
      addable
      onAdd={() => store.getState().addPane({ ...tabs.tab3, isNewTab: true }, { tabId: 'tab3' })}
      onBeforeChange={() => {
        // 例如：取消进行中的请求
      }}
    />
  );
}
```

## 在组件外读写状态

```tsx
import { useEditTabsStore } from 'react-editable-tabs';

// 组件内订阅（选择器返回对象/数组时自动浅比较）
const panes = useEditTabsStore(store, (state) => state.panes);
const activeKey = useEditTabsStore(store, (state) => state.activeKey);

// 组件外命令式调用
store.getState().addPane({ ...tabs.tab3, isNewTab: true }, { tabId: 'tab3', shareInfo: { filter } });
store.getState().removePane(key);
store.getState().clearShareInfo();
```

## API

### `createEditTabsStore(options)`

| 选项 | 类型 | 说明 |
|---|---|---|
| `tabs` | `Record<string, TabDefinition>` | 标签定义字典 |
| `storage` | `KeyValueStorage` | 可选。`{ getItem, setItem }`，用于持久化标签显示设置 |
| `storageKey` | `string` | 可选，默认 `'edit-tabs'` |

`TabDefinition`：`{ title, defShow?, content, disabled? }`
- `defShow: true` → 初始化即存在，且不可关闭
- `disabled: true` → 设置面板中禁止隐藏，始终可见

### store 状态与动作

| 成员 | 说明 |
|---|---|
| `panes` | `Pane[]`：`{ key, tabId, title, content, closable, isNewTab?, paneDetail?, disabled? }` |
| `activeKey` | 当前激活的 pane key |
| `shareInfo` | 一次性共享数据，读取后调 `clearShareInfo()` |
| `visibleTabIds` | `null` 表示未设置（按 `defShow` 展示） |
| `addPane(pane, options?)` | 追加并激活，返回新 key。`options: { tabId?, shareInfo? }` |
| `removePane(key)` | 关闭标签并按规则决定新的激活项 |
| `setActiveKey(key)` | 激活指定 key（不存在则忽略） |
| `activateByTabId(tabId)` | 按 tabId 激活第一个匹配项，返回是否命中 |
| `clearShareInfo()` | 清空共享数据 |
| `setVisibleTabIds(ids)` | 设置可见集合并持久化 |
| `setTabs(tabs)` | 替换定义并重建标签页 |
| `reset()` | 回到初始标签页（保留可见性设置） |

### `<EditTabs />`

| prop | 类型 | 说明 |
|---|---|---|
| `store` | `EditTabsStore` | 必填 |
| `addable` | `boolean` | 显示 ➕ 新建按钮 |
| `onAdd` | `() => void` | 点击 ➕ 的回调 |
| `onBeforeChange` | `(nextKey, prevKey) => void` | 切换前回调，可用于取消进行中的请求 |
| `showSettingTool` | `boolean` | 显示标签显示设置面板 |
| `destroyInactivePane` | `boolean` | 切换后卸载非激活面板内容（默认仅隐藏） |
| `extra` | `ReactNode` | 标签栏右侧额外内容 |
| `height` | `number \| string` | 固定高度；不传则撑满父容器 |
| `className` / `style` | | 根节点样式 |
| `ariaLabel` | `string` | tablist 的无障碍名称 |

## 导出清单

`EditTabs`（具名与默认）、`TabSettingTool`、`createEditTabsStore`、`useEditTabsStore`，以及纯函数
`buildInitialPanes`、`resolveVisiblePanes`、`resolveActiveKey`、`resolveNextActiveKey`、
`parseVisibleTabIds`、`serializeVisibleTabIds`、`createMemoryStorage`、`createPaneKey`；类型见 `src/index.ts`。

## 样式与主题

样式以独立 CSS 文件发布（`react-editable-tabs/style.css`），通过 CSS 变量定制：

`--ret-color-bg`、`--ret-color-bar-bg`、`--ret-color-tab-bg`、`--ret-color-tab-hover-bg`、
`--ret-color-tab-active-bg`、`--ret-color-text`、`--ret-color-text-muted`、`--ret-color-border`、
`--ret-color-accent`、`--ret-radius`、`--ret-tab-height`、`--ret-tab-padding-x`、`--ret-gap`、`--ret-font-size`。

内置 `prefers-color-scheme: dark` 适配。

## SSR

模块加载期不访问 `window` / `localStorage`。持久化通过 `storage` 选项注入；未注入时使用内存实现。

## 本地开发

```bash
pnpm test          # 单元测试
pnpm demo:dev      # 本地 demo
pnpm build         # 构建产物
```
