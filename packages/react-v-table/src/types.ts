import type { ColDef, ICellRendererParams } from 'ag-grid-community';
import type { ReactNode } from 'react';

/** 排序方向 */
export type SortDirection = 'asc' | 'desc';

/**
 * 注入的键值存储。
 * 模块加载期与渲染期都不直接访问 window / localStorage；不注入时使用内存实现（SSR 安全）。
 */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * 列定义。
 * 在 AG Grid 的 ColDef 基础上：field / headerName 必填，
 * cellRenderer 收敛为「返回 ReactNode 的函数」，表头内容用 headerRender。
 */
export interface VTableColumn<TData = Record<string, unknown>>
  extends Omit<
    ColDef<TData>,
    'field' | 'headerName' | 'cellRenderer' | 'headerComponent' | 'headerComponentParams'
  > {
  field: string;
  headerName: string;
  /** 请求后端时使用的字段名，缺省用 field */
  basefield?: string;
  /** 列设置菜单中的排序权重，越小越靠前 */
  priority?: number;
  /** 单元格渲染器 */
  cellRenderer?: (params: ICellRendererParams<TData>) => ReactNode;
  /** 自定义表头内容 */
  headerRender?: ReactNode | ((headerName: string) => ReactNode);
}

/** 持久化的列状态：顺序即数组顺序 */
export interface ColumnStorageItem {
  field: string;
  basefield?: string;
  width?: number;
  hide?: boolean;
}

export interface VTablePagination {
  total: number;
  pageSize: number;
  current: number;
}

/** 行选择回调载荷：在行数据上附加 AG Grid 的行 id 与选中状态 */
export type RowSelectPayload<TData> = TData & { id: string; selected: boolean };

/** 列设置菜单选项 */
export interface ColumnSettingOption {
  label: string;
  value: string;
  disabled?: boolean;
}
