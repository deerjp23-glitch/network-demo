import type { ICellRendererParams } from 'ag-grid-community';
import type { ReactNode } from 'react';
import type {
  ColumnStorageItem,
  KeyValueStorage,
  SortDirection,
  VTableColumn,
} from './types';

/** 序号列的字段名，不参与持久化 */
export const SEQUENCE_FIELD = '#';

/** 未声明宽度时用于估算总宽度的默认值 */
export const DEFAULT_COLUMN_WIDTH = 100;

/** 拼接 className，过滤空值 */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/** 内存存储：未注入 storage 时使用，SSR 安全 */
export function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (key) => (map.has(key) ? (map.get(key) as string) : null),
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

function isColumnStorageItem(value: unknown): value is ColumnStorageItem {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ColumnStorageItem).field === 'string'
  );
}

/** 解析持久化的列状态；非法 JSON / 非数组 / 空数组都返回 null */
export function parseColumnCache(raw: string | null | undefined): ColumnStorageItem[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const items = parsed
      .filter(isColumnStorageItem)
      .filter((item) => item.field !== SEQUENCE_FIELD);
    return items.length > 0 ? items : null;
  } catch {
    return null;
  }
}

export function serializeColumnCache(items: ColumnStorageItem[]): string {
  return JSON.stringify(
    items
      .filter((item) => item.field !== SEQUENCE_FIELD)
      .map(({ field, basefield, width, hide }) => ({ field, basefield, width, hide })),
  );
}

export function readColumnCache(
  storage: KeyValueStorage,
  key: string,
): ColumnStorageItem[] | null {
  return parseColumnCache(storage.getItem(key));
}

/** 字段集合是否变化（新增或删除列） */
export function hasFieldChange(currentFields: string[], cachedFields: string[]): boolean {
  if (currentFields.length !== cachedFields.length) return true;
  const cached = new Set(cachedFields);
  return currentFields.some((field) => !cached.has(field));
}

export interface ResolveColumnsInput<TData> {
  columns: VTableColumn<TData>[];
  /** 用户态（顺序 / 显隐 / 宽度）；null 表示尚未设置 */
  state: ColumnStorageItem[] | null;
  /** 默认显示的列；不传表示全部显示 */
  defaultShowCols?: string[];
}

/**
 * 把传入的列与用户态合并：
 * - 字段集合没变 → 按用户态的顺序、显隐、宽度输出；
 * - 字段集合变了（或没有用户态）→ 回到默认（defaultShowCols 或全部显示）。
 * 不修改入参，返回新的数组与列对象。
 */
export function resolveColumns<TData>({
  columns,
  state,
  defaultShowCols,
}: ResolveColumnsInput<TData>): VTableColumn<TData>[] {
  const currentFields = columns.map((col) => col.field);

  if (state && !hasFieldChange(currentFields, state.map((item) => item.field))) {
    const byField = new Map(columns.map((col) => [col.field, col]));
    return state
      .filter((item) => byField.has(item.field))
      .map((item) => {
        const col = byField.get(item.field) as VTableColumn<TData>;
        return {
          ...col,
          hide: item.hide === true,
          width: item.width ?? col.width,
        };
      });
  }

  if (defaultShowCols) {
    return columns.map((col) => ({ ...col, hide: !defaultShowCols.includes(col.field) }));
  }

  return columns.map((col) => ({ ...col }));
}

/** 列定义 → 持久化结构（不含序号列） */
export function toStorageItems<TData>(columns: VTableColumn<TData>[]): ColumnStorageItem[] {
  return columns
    .filter((col) => col.field !== SEQUENCE_FIELD)
    .map((col) => ({
      field: col.field,
      basefield: col.basefield,
      width: col.width,
      hide: col.hide === true,
    }));
}

/** 当前可见的字段（不含序号列） */
export function resolveVisibleFields<TData>(columns: VTableColumn<TData>[]): string[] {
  return columns
    .filter((col) => col.field !== SEQUENCE_FIELD && col.hide !== true)
    .map((col) => col.field);
}

/** 字段 → 请求后端使用的字段名 */
export function toBaseFields<TData>(columns: VTableColumn<TData>[], fields: string[]): string[] {
  return columns
    .filter((col) => fields.includes(col.field))
    .map((col) => col.basefield || col.field);
}

/** 按声明宽度估算可见列总宽 */
export function computeDisplayedWidth<TData>(columns: VTableColumn<TData>[]): number {
  return columns
    .filter((col) => col.hide !== true)
    .reduce(
      (total, col) => total + (typeof col.width === 'number' ? col.width : DEFAULT_COLUMN_WIDTH),
      0,
    );
}

/** 列总宽小于容器宽度时，让 AG Grid 把列撑满 */
export function shouldFitColumns(displayedWidth: number, containerWidth: number): boolean {
  return containerWidth > 0 && displayedWidth < containerWidth;
}

/** 前端分页切片 */
export function slicePage<T>(data: T[] | undefined, current: number, pageSize: number): T[] {
  if (!data) return [];
  if (!Number.isFinite(current) || !Number.isFinite(pageSize) || pageSize <= 0) return data;
  const start = Math.max(0, (current - 1) * pageSize);
  return data.slice(start, start + pageSize);
}

/** 表头排序循环：未排序 → 降序 → 升序 → 降序 */
export function nextSortDirection(current: SortDirection | null | undefined): SortDirection {
  return current === 'desc' ? 'asc' : 'desc';
}

export function normalizeSort(value: unknown): SortDirection | null {
  return value === 'asc' || value === 'desc' ? value : null;
}

export interface Debounced<Args extends unknown[]> {
  (...args: Args): void;
  cancel(): void;
}

export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  wait: number,
): Debounced<Args> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const debounced = (...args: Args) => {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      fn(...args);
    }, wait);
  };
  debounced.cancel = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  };
  return debounced;
}

/** 序号列：从 1 开始，取自行节点的 rowIndex */
export function buildSequenceColumn<TData>(
  render?: (params: ICellRendererParams<TData>) => ReactNode,
): VTableColumn<TData> {
  return {
    field: SEQUENCE_FIELD,
    headerName: '#',
    pinned: 'left',
    maxWidth: 120,
    sortable: false,
    resizable: false,
    cellRenderer:
      render ??
      ((params) => (params.node.rowIndex == null ? '' : String(params.node.rowIndex + 1))),
  };
}
