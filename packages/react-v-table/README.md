# react-v-table

基于 **AG Grid 37** 的虚拟滚动表格组件：列持久化、列宽拖拽、列拖拽排序、列显隐设置、服务端排序、行选择、分页。

- 渲染层用 AG Grid 社区版（MIT），模块在包内注册（`AllCommunityModule`），开箱即用
- 零 antd / ahooks / lodash / classnames 依赖；工具栏、列设置菜单、分页、加载遮罩全部自写
- 主题走 AG Grid Theming API（`themeQuartz` + 深浅色），样式以 CSS Modules 产出 `dist/style.css`
- 持久化通过 `storage` 注入，模块加载期不访问 `window` / `localStorage`

## 安装

```bash
pnpm add react-v-table
```

peer 依赖：`react ^19`、`react-dom ^19`。`ag-grid-community` / `ag-grid-react` 37 作为依赖一起安装并打包。

## 最小用法

```tsx
import { useMemo } from 'react';
import type { VTableColumn } from 'react-v-table';
import { VTable } from 'react-v-table';
import 'react-v-table/style.css';

interface Row {
  id: string;
  name: string;
  score: number;
}

const columns: VTableColumn<Row>[] = [
  { field: 'id', headerName: '编号', pinned: 'left', width: 120 },
  { field: 'name', headerName: '名称', sortable: true },
  { field: 'score', headerName: '分数', sortable: true, cellRenderer: (p) => <b>{p.value}</b> },
];

export function Page({ rows }: { rows: Row[] }) {
  const storage = useMemo(() => window.localStorage, []);
  return (
    <VTable<Row>
      columns={columns}
      data={rows}
      tableKey="demo-table"
      storage={storage}
      showSequence
      getRowId={(row) => row.id}
      pagination={{ total: rows.length, pageSize: 20, current: 1 }}
      onSortChange={(field, direction) => console.log(field, direction)}
      onRowSelect={(row) => console.log(row.id, row.selected)}
    />
  );
}
```

## `<VTable />` 属性

| prop | 类型 | 说明 |
|---|---|---|
| `columns` | `VTableColumn<T>[]` | 必填，见下 |
| `data` | `T[]` | 行数据（受控）。加载中保留上一份数据，避免闪烁 |
| `tableKey` | `string` | 列设置持久化 key；不传不持久化 |
| `storage` | `KeyValueStorage` | `{ getItem, setItem }`；不传用内存实现（SSR 安全） |
| `persistColumns` | `boolean` | 是否写入 storage，默认 `true` |
| `showColSetting` | `boolean` | 是否显示列设置入口，默认 `true` |
| `defaultShowCols` | `string[]` | 默认显示的列；不传表示全部显示 |
| `showSequence` | `boolean \| { render }` | 序号列（固定在左侧） |
| `rowSelection` | `'single' \| 'multiple'` | 仅在提供 `onRowSelect` 时生效，默认 `multiple` |
| `onRowSelect` | `(row: T & { id, selected }) => void` | 行选择回调 |
| `onSortChange` | `(field, direction, column?) => void` | 用户点击表头排序时触发 |
| `onColumnChange` | `(baseFields: string[]) => void` | 列显隐变化；仅当新集合不是原集合子集时触发 |
| `alwaysNotifyColumnChange` | `boolean` | 子集变化也触发 `onColumnChange` |
| `onColumnResized` / `onColumnMoved` | `({ columns }) => void` | 列宽 / 列序变化（已防抖 / 仅在拖拽完成时） |
| `onSaveColumnSetting` | `({ columns }) => void` | 列设置菜单确认时触发 |
| `onResetColumnSetting` | `() => void` | `persistColumns=false` 时由外部接管重置 |
| `onCellClicked` | `(event) => void` | 透传 AG Grid 事件 |
| `pagination` | `{ total, pageSize, current }` | 分页信息 |
| `onPageChange` | `(current, pageSize) => void` | 提供时不做前端切片，由外部翻页 |
| `renderPagination` | `(props) => ReactNode` | 自定义分页 UI |
| `loading` / `loadingTipContent` | `boolean` / `(seconds) => ReactNode` | 加载遮罩；提示延迟 3 秒出现 |
| `extraTool` | `ReactNode` | 工具栏额外内容 |
| `autoHeight` | `boolean \| { bottom }` | 按视口高度自适应，默认开启 |
| `defaultSortField` | `string` | 初始按该字段降序 |
| `getRowId` | `(row: T) => string` | 行 id |
| `sortMode` | `'server' \| 'client'` | 默认 `server`：只上报排序，不在本地重排 |
| `dark` / `theme` | `boolean` / `Theme` | 深色 / 自定义 AG Grid 主题 |
| `gridOptions` | `Omit<AgGridReactProps<T>, 内部接管的属性>` | 透传 AG Grid 配置的逃生舱 |
| `className` / `style` / `tableContainerStyle` | | 样式 |
| `ref` | `Ref<AgGridReact<T>>` | AG Grid 实例（逃生舱） |

### `VTableColumn<T>`

在 `ColDef` 基础上：`field` / `headerName` 必填，`cellRenderer` 收敛为「返回 ReactNode 的函数」，表头内容用 `headerRender`，另有：

- `basefield`：请求后端时使用的字段名，缺省用 `field`
- `priority`：列设置菜单中的排序权重
- `headerRender`：`ReactNode` 或 `(headerName) => ReactNode`

## 导出清单

`VTable`（具名与默认）、`TableHeader`、`ColumnSettingMenu`、`Pagination`、`TableEmpty`、`TableLoading`，以及纯函数
`resolveColumns`、`toStorageItems`、`resolveVisibleFields`、`toBaseFields`、`parseColumnCache`、`serializeColumnCache`、
`readColumnCache`、`hasFieldChange`、`computeDisplayedWidth`、`shouldFitColumns`、`slicePage`、`nextSortDirection`、
`normalizeSort`、`buildSequenceColumn`、`createMemoryStorage`、`debounce`、`cx`、`SEQUENCE_FIELD`；类型见 `src/index.ts`。

## 样式与主题

样式以独立 CSS 文件发布（`react-v-table/style.css`），可用 CSS 变量定制：
`--vt-color-text`、`--vt-color-text-muted`、`--vt-color-border`、`--vt-color-bg`、`--vt-color-accent`、`--vt-color-caret`、`--vt-color-mask`。

表格本体样式由 AG Grid Theming API 注入，无需引入 AG Grid 的 CSS 文件；深色用 `dark` 属性切换。

## 持久化

列的顺序 / 显隐 / 宽度以 `tableKey` 为键写入注入的 `storage`（JSON 数组，序号列不参与）。
读取在首次渲染与 `tableKey` 变化时进行；字段集合发生变化（新增或删除列）时自动丢弃旧缓存。

## SSR

模块加载期不访问 `window` / `localStorage`；`storage` 未注入时使用内存实现。

- 选择列独立成一列（AG Grid 37 的选择列），序号列只显示行号。
- 排序默认服务端（不在本地重排），需要本地排序时传 `sortMode="client"`。
- 刷新后如果列总宽小于容器宽度，会重新撑满（与旧实现一致），因此持久化的宽度可能被微调。
- 外观不保持 antd / alpine 皮肤。

## 本地开发

```bash
pnpm test          # 单元测试
pnpm demo:dev      # 本地 demo
pnpm build         # 构建产物
pnpm demo:build && pnpm demo:preview   # 生产构建产物预览（4173）
```
