import './agGridSetup';
import type {
  CellClickedEvent,
  ColDef,
  ColumnMovedEvent,
  ColumnResizedEvent,
  GridApi,
  GridReadyEvent,
  ICellRendererParams,
  RowSelectedEvent,
  RowSelectionOptions,
  SortChangedEvent,
  Theme,
} from 'ag-grid-community';
import { colorSchemeDark, colorSchemeLight, themeQuartz } from 'ag-grid-community';
import type { AgGridReactProps } from 'ag-grid-react';
import { AgGridReact } from 'ag-grid-react';
import type { CSSProperties, MutableRefObject, ReactElement, ReactNode, Ref } from 'react';
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AutoHeightContainer from './components/AutoHeightContainer';
import ColumnSettingMenu from './components/ColumnSettingMenu';
import type { PaginationProps } from './components/Pagination';
import Pagination from './components/Pagination';
import TableEmpty from './components/TableEmpty';
import TableHeader from './components/TableHeader';
import TableLoading from './components/TableLoading';
import {
  SEQUENCE_FIELD,
  buildSequenceColumn,
  computeDisplayedWidth,
  createMemoryStorage,
  cx,
  debounce,
  hasFieldChange,
  normalizeSort,
  readColumnCache,
  resolveColumns,
  resolveVisibleFields,
  serializeColumnCache,
  shouldFitColumns,
  slicePage,
  toBaseFields,
  toStorageItems,
} from './pure';
import type {
  ColumnSettingOption,
  ColumnStorageItem,
  KeyValueStorage,
  RowSelectPayload,
  SortDirection,
  VTableColumn,
  VTablePagination,
} from './types';
import styles from './VTable.module.css';

/** 组件内部接管、不允许通过 gridOptions 覆盖的属性 */
type ManagedGridOptions =
  | 'columnDefs'
  | 'defaultColDef'
  | 'rowData'
  | 'theme'
  | 'rowSelection'
  | 'getRowId'
  | 'onGridReady'
  | 'onSortChanged'
  | 'onColumnResized'
  | 'onColumnMoved'
  | 'onRowSelected'
  | 'onCellClicked';

export interface VTableProps<TData> {
  columns: VTableColumn<TData>[];
  data?: TData[];
  /** 列设置的持久化 key；不传则不持久化 */
  tableKey?: string;
  /** 注入的存储；不传使用内存实现 */
  storage?: KeyValueStorage;
  /** 是否把列设置写入 storage，默认 true */
  persistColumns?: boolean;
  /** 是否显示列设置入口，默认 true */
  showColSetting?: boolean;
  /** 默认显示的列；不传表示全部显示 */
  defaultShowCols?: string[];
  /** 序号列；传对象可自定义渲染 */
  showSequence?: boolean | { render: (params: ICellRendererParams<TData>) => ReactNode };
  /** 行选择模式；仅在提供 onRowSelect 时生效 */
  rowSelection?: 'single' | 'multiple';
  onRowSelect?: (row: RowSelectPayload<TData>) => void;
  onSortChange?: (
    field: string,
    direction: SortDirection,
    column?: VTableColumn<TData>,
  ) => void;
  /** 列显隐变化；仅当新显示集合不是原来的子集时触发（可用 alwaysNotifyColumnChange 放开） */
  onColumnChange?: (baseFields: string[]) => void;
  /** 始终触发 onColumnChange */
  alwaysNotifyColumnChange?: boolean;
  onColumnResized?: (args: { columns: ColumnStorageItem[] }) => void;
  onColumnMoved?: (args: { columns: ColumnStorageItem[] }) => void;
  onSaveColumnSetting?: (args: { columns: VTableColumn<TData>[] }) => void;
  onResetColumnSetting?: () => void;
  onCellClicked?: (event: CellClickedEvent<TData>) => void;
  pagination?: VTablePagination;
  onPageChange?: (current: number, pageSize: number) => void;
  /** 自定义分页渲染 */
  renderPagination?: (props: PaginationProps) => ReactNode;
  loading?: boolean;
  loadingTipContent?: (waitedSeconds: number) => ReactNode;
  /** 工具栏额外内容 */
  extraTool?: ReactNode;
  /** 按视口高度自适应；默认开启，可传 { bottom } 指定底部偏移 */
  autoHeight?: boolean | { bottom?: number };
  /** 初始排序字段（降序） */
  defaultSortField?: string;
  getRowId?: (data: TData) => string;
  /** server：只上报排序，不在本地排序（默认）；client：本地排序 */
  sortMode?: 'server' | 'client';
  /** 深色主题 */
  dark?: boolean;
  /** 自定义 AG Grid 主题 */
  theme?: Theme;
  /** 透传给 AG Grid 的其他配置（内部接管的属性除外） */
  gridOptions?: Omit<AgGridReactProps<TData>, ManagedGridOptions>;
  className?: string;
  style?: CSSProperties;
  tableContainerStyle?: CSSProperties;
}

const HEADER_HEIGHT = 38;

function toColDef<TData>(col: VTableColumn<TData>): ColDef<TData> {
  const rest: Record<string, unknown> = { ...col };
  // 这些是组件自己的字段，不传给 AG Grid
  delete rest.headerRender;
  delete rest.priority;
  delete rest.basefield;

  const headerRender = col.headerRender;
  const content =
    typeof headerRender === 'function' ? headerRender(col.headerName) : (headerRender ?? col.headerName);

  const def = rest as ColDef<TData>;
  def.headerComponent = TableHeader;
  def.headerComponentParams = { content };
  return def;
}

function InnerTable<TData = Record<string, unknown>>(
  props: VTableProps<TData>,
  ref: Ref<AgGridReact<TData>>,
) {
  const {
    columns: columnsProp,
    data,
    tableKey,
    storage,
    persistColumns = true,
    showColSetting = true,
    defaultShowCols,
    showSequence,
    rowSelection = 'multiple',
    onRowSelect,
    onSortChange,
    onColumnChange,
    alwaysNotifyColumnChange = false,
    onColumnResized,
    onColumnMoved,
    onSaveColumnSetting,
    onResetColumnSetting,
    onCellClicked,
    pagination,
    onPageChange,
    renderPagination,
    loading = false,
    loadingTipContent,
    extraTool,
    autoHeight = {},
    defaultSortField,
    getRowId,
    sortMode = 'server',
    dark = false,
    theme,
    gridOptions,
    className,
    style,
    tableContainerStyle,
  } = props;

  // ---- 存储：注入优先，未注入用内存实现；不直接访问 window ----
  const memoryStorageRef = useRef<KeyValueStorage | null>(null);
  if (!memoryStorageRef.current) memoryStorageRef.current = createMemoryStorage();
  const storageRef = useRef<KeyValueStorage>(memoryStorageRef.current);
  storageRef.current = storage ?? memoryStorageRef.current;

  // ---- 列状态（顺序 / 显隐 / 宽度）----
  const [columnState, setColumnState] = useState<ColumnStorageItem[] | null>(() =>
    tableKey && persistColumns ? readColumnCache(storageRef.current, tableKey) : null,
  );

  useEffect(() => {
    setColumnState(tableKey && persistColumns ? readColumnCache(storageRef.current, tableKey) : null);
  }, [tableKey, persistColumns]);

  const fieldSignature = columnsProp.map((col) => col.field).join('\u0000');
  useEffect(() => {
    setColumnState((prev) => {
      if (!prev) return null;
      const currentFields = fieldSignature ? fieldSignature.split('\u0000') : [];
      return hasFieldChange(currentFields, prev.map((item) => item.field)) ? null : prev;
    });
  }, [fieldSignature]);

  const resolvedColumns = useMemo(
    () => resolveColumns({ columns: columnsProp, state: columnState, defaultShowCols }),
    [columnsProp, columnState, defaultShowCols],
  );

  const resolvedColumnsRef = useRef(resolvedColumns);
  resolvedColumnsRef.current = resolvedColumns;

  const storageItems = useMemo(() => toStorageItems(resolvedColumns), [resolvedColumns]);
  const lastPersistedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!tableKey || !persistColumns) return;
    const serialized = serializeColumnCache(storageItems);
    const stamp = `${tableKey}\u0000${serialized}`;
    if (stamp === lastPersistedRef.current) return;
    lastPersistedRef.current = stamp;
    storageRef.current.setItem(tableKey, serialized);
  }, [storageItems, tableKey, persistColumns]);

  // ---- AG Grid 列定义 ----
  const columnDefs = useMemo<ColDef<TData>[]>(() => {
    const defs = resolvedColumns.map(toColDef);
    if (showSequence) {
      defs.unshift(
        buildSequenceColumn(
          typeof showSequence === 'object' ? showSequence.render : undefined,
        ) as ColDef<TData>,
      );
    }
    return defs;
  }, [resolvedColumns, showSequence]);

  const defaultColDef = useMemo<ColDef<TData>>(
    () => ({
      resizable: true,
      unSortIcon: true,
      sortingOrder: ['desc', 'asc'],
      // 服务端排序：本地不重排，只上报
      ...(sortMode === 'server' ? { comparator: () => 0 } : null),
    }),
    [sortMode],
  );

  const rowSelectionConfig = useMemo<RowSelectionOptions<TData> | undefined>(() => {
    if (!onRowSelect) return undefined;
    if (rowSelection === 'single') {
      return { mode: 'singleRow', checkboxes: true, enableClickSelection: false };
    }
    return {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: false,
      enableClickSelection: false,
      hideDisabledCheckboxes: false,
    };
  }, [onRowSelect, rowSelection]);

  const gridTheme = useMemo(
    () => theme ?? themeQuartz.withPart(dark ? colorSchemeDark : colorSchemeLight),
    [theme, dark],
  );

  // ---- 实例与容器 ----
  const gridRef = useRef<AgGridReact<TData> | null>(null);
  const setGridInstance = useCallback(
    (instance: AgGridReact<TData> | null) => {
      gridRef.current = instance;
      if (typeof ref === 'function') ref(instance);
      else if (ref) (ref as MutableRefObject<AgGridReact<TData> | null>).current = instance;
    },
    [ref],
  );

  // 用 state 保存容器节点：自适应高度模式下内容区首帧不渲染，
  // 只依赖 mount 时机的 effect 拿不到节点。
  const [containerNode, setContainerNode] = useState<HTMLDivElement | null>(null);
  const containerWidthRef = useRef(0);
  useEffect(() => {
    if (!containerNode) return;
    const measure = () => {
      containerWidthRef.current = containerNode.getBoundingClientRect().width;
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(containerNode);
    return () => observer.disconnect();
  }, [containerNode]);

  const [gridReady, setGridReady] = useState(false);

  const collectState = useCallback((api: GridApi<TData>): ColumnStorageItem[] => {
    const byField = new Map(resolvedColumnsRef.current.map((col) => [col.field, col]));
    return api
      .getAllGridColumns()
      .map((col) => ({ col, field: col.getColDef().field }))
      .filter(({ field }) => !!field && field !== SEQUENCE_FIELD && byField.has(field))
      .map(({ col, field }) => ({
        field: field as string,
        basefield: byField.get(field as string)?.basefield,
        width: col.getActualWidth(),
        hide: !!col.getColDef().hide,
      }));
  }, []);

  const handleGridReady = (event: GridReadyEvent<TData>) => {
    setGridReady(true);
    if (defaultSortField) {
      event.api.applyColumnState({ state: [{ colId: defaultSortField, sort: 'desc' }] });
    }
    const displayedWidth = event.api
      .getAllDisplayedColumns()
      .reduce((total, col) => total + col.getActualWidth(), 0);
    if (shouldFitColumns(displayedWidth, containerWidthRef.current)) {
      event.api.sizeColumnsToFit();
    }
  };

  // 可见列集合变化时才重新撑满，避免用户拖拽列宽后被覆盖
  const visibleSignature = resolvedColumns
    .filter((col) => col.hide !== true)
    .map((col) => col.field)
    .join('\u0000');
  useEffect(() => {
    const api = gridRef.current?.api;
    if (!api || !gridReady) return;
    if (shouldFitColumns(computeDisplayedWidth(resolvedColumnsRef.current), containerWidthRef.current)) {
      api.sizeColumnsToFit();
    }
  }, [visibleSignature, gridReady]);

  const handleColumnMoved = (event: ColumnMovedEvent<TData>) => {
    if (!event.finished) return;
    if (event.source !== 'uiColumnDragged' && event.source !== 'uiColumnMoved') return;
    const items = collectState(event.api);
    setColumnState(items);
    onColumnMoved?.({ columns: items });
  };

  const handleColumnResized = useMemo(
    () =>
      debounce((event: ColumnResizedEvent<TData>) => {
        if (event.source !== 'uiColumnResized') return;
        const api = gridRef.current?.api;
        if (!api) return;
        const items = collectState(api);
        setColumnState(items);
        onColumnResized?.({ columns: items });
      }, 100),
    [collectState, onColumnResized],
  );

  useEffect(() => () => handleColumnResized.cancel(), [handleColumnResized]);

  const handleSortChanged = (event: SortChangedEvent<TData>) => {
    if (event.source !== 'uiColumnSorted') return;
    const sorted = event.api.getColumnState().find((item) => !!item.sort);
    if (!sorted) return;
    const direction = normalizeSort(sorted.sort);
    if (!direction) return;
    onSortChange?.(
      sorted.colId,
      direction,
      resolvedColumnsRef.current.find((col) => col.field === sorted.colId),
    );
  };

  const handleRowSelected = (event: RowSelectedEvent<TData>) => {
    const row = event.data;
    if (!row || !onRowSelect) return;
    onRowSelect({
      ...(row as object),
      id: event.node.id ?? '',
      selected: !!event.node.isSelected(),
    } as RowSelectPayload<TData>);
  };

  const handleCellClicked = (event: CellClickedEvent<TData>) => {
    onCellClicked?.(event);
  };

  const handleColumnHideChange = (fields: string[]) => {
    const current = resolvedColumnsRef.current;
    const prevVisible = resolveVisibleFields(current);
    setColumnState(
      toStorageItems(current).map((item) => ({ ...item, hide: !fields.includes(item.field) })),
    );
    onSaveColumnSetting?.({
      columns: current.map((col) => ({ ...col, hide: !fields.includes(col.field) })),
    });
    if (alwaysNotifyColumnChange || fields.some((field) => !prevVisible.includes(field))) {
      onColumnChange?.(toBaseFields(current, fields));
    }
  };

  const handleReset = () => {
    if (!persistColumns) {
      onResetColumnSetting?.();
      return;
    }
    handleColumnHideChange(defaultShowCols ?? columnsProp.map((col) => col.field));
  };

  // ---- 分页与数据 ----
  const needSplitData = !onPageChange && !!pagination;
  const [internalPagination, setInternalPagination] = useState<
    { currentPage: number; pageSize: number } | undefined
  >(() =>
    pagination ? { currentPage: pagination.current, pageSize: pagination.pageSize } : undefined,
  );

  useEffect(() => {
    if (pagination?.current && pagination?.pageSize) {
      setInternalPagination({ currentPage: pagination.current, pageSize: pagination.pageSize });
    }
  }, [pagination?.current, pagination?.pageSize]);

  useEffect(() => {
    if (!needSplitData) return;
    setInternalPagination((prev) => (prev ? { ...prev, currentPage: 1 } : prev));
  }, [data, needSplitData]);

  // 加载中保留上一份数据，避免表格闪烁
  const [displayData, setDisplayData] = useState<TData[]>([]);
  useEffect(() => {
    if (loading) return;
    const source =
      needSplitData && internalPagination
        ? slicePage(data, internalPagination.currentPage, internalPagination.pageSize)
        : (data ?? []);
    setDisplayData(source);
  }, [data, internalPagination, loading, needSplitData]);

  const handlePageChange = (current: number, pageSize: number) => {
    setInternalPagination({ currentPage: current, pageSize });
    onPageChange?.(current, pageSize);
  };

  // ---- 工具栏 ----
  const menuOptions = useMemo<ColumnSettingOption[]>(
    () =>
      resolvedColumns
        .filter((col) => col.field !== SEQUENCE_FIELD)
        .slice()
        .sort((left, right) =>
          typeof left.priority === 'number' && typeof right.priority === 'number'
            ? left.priority - right.priority
            : 0,
        )
        .map((col) => ({
          label: col.headerName,
          value: col.field,
          disabled: !!col.pinned,
        })),
    [resolvedColumns],
  );

  const visibleFields = useMemo(() => resolveVisibleFields(resolvedColumns), [resolvedColumns]);

  const toolbar =
    extraTool || showColSetting ? (
      <div className={styles.toolbar}>
        <div className={styles.extra}>{extraTool}</div>
        {showColSetting ? (
          <ColumnSettingMenu
            options={menuOptions}
            value={visibleFields}
            onChange={handleColumnHideChange}
            resetValues={defaultShowCols}
            onReset={handleReset}
          />
        ) : null}
      </div>
    ) : null;

  const paginationProps: PaginationProps | null = internalPagination
    ? {
        current: internalPagination.currentPage,
        pageSize: internalPagination.pageSize,
        total: pagination?.total ?? 0,
        onChange: handlePageChange,
      }
    : null;

  const autoHeightEnabled = autoHeight !== false;
  const autoHeightBottom = typeof autoHeight === 'object' ? (autoHeight.bottom ?? 0) : 0;

  return (
    <AutoHeightContainer
      autoHeight={autoHeightEnabled}
      bottom={autoHeightBottom}
      header={toolbar}
      className={cx(styles.root, dark && styles.dark, className)}
      style={style}
    >
      <div className={styles.body} ref={setContainerNode} style={tableContainerStyle}>
        <div
          className={styles.loadingMask}
          style={{ display: loading ? 'flex' : 'none' }}
          aria-hidden={!loading}
        >
          {loading ? <TableLoading loadingTipContent={loadingTipContent} /> : null}
        </div>
        <AgGridReact<TData>
          {...gridOptions}
          ref={setGridInstance}
          theme={gridTheme}
          rowData={displayData}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          sortingOrder={['desc', 'asc']}
          suppressMultiSort
          rowSelection={rowSelectionConfig}
          headerHeight={HEADER_HEIGHT}
          noRowsOverlayComponent={TableEmpty}
          noRowsOverlayComponentParams={{ height: '100%' }}
          getRowId={getRowId ? (params) => getRowId(params.data as TData) : undefined}
          onGridReady={handleGridReady}
          onCellClicked={handleCellClicked}
          onSortChanged={handleSortChanged}
          onColumnResized={handleColumnResized}
          onColumnMoved={handleColumnMoved}
          onRowSelected={handleRowSelected}
        />
      </div>
      {paginationProps ? (
        <div className={styles.footer}>
          {renderPagination ? renderPagination(paginationProps) : <Pagination {...paginationProps} />}
        </div>
      ) : null}
    </AutoHeightContainer>
  );
}

const VTable = forwardRef(InnerTable) as <TData = Record<string, unknown>>(
  props: VTableProps<TData> & { ref?: Ref<AgGridReact<TData>> },
) => ReactElement | null;

export default VTable;
