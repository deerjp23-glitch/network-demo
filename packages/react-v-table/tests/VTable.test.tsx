import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import VTable from '../src/VTable';
import { createMemoryStorage } from '../src/pure';
import type { VTableColumn } from '../src/types';

const mocks = vi.hoisted(() => {
  const captured: any[] = [];
  const api = {
    getAllGridColumns: vi.fn(() => [] as any[]),
    getAllDisplayedColumns: vi.fn(() => [] as any[]),
    getColumnState: vi.fn(() => [] as any[]),
    applyColumnState: vi.fn(),
    sizeColumnsToFit: vi.fn(),
  };
  return { captured, api };
});

vi.mock('ag-grid-react', async () => {
  const React = await import('react');
  const AgGridReact = React.forwardRef((props: any, ref: any) => {
    mocks.captured.push(props);
    React.useImperativeHandle(ref, () => ({ api: mocks.api }), []);
    return React.createElement('div', { 'data-testid': 'ag-grid' });
  });
  return { AgGridReact };
});

interface Row {
  id: string;
  a: string;
  b: string;
  c: string;
}

const columns: VTableColumn<Row>[] = [
  { field: 'a', headerName: '列A' },
  { field: 'b', headerName: '列B', basefield: 'B_BASE' },
  { field: 'c', headerName: '列C' },
];

const data: Row[] = [
  { id: '1', a: 'a1', b: 'b1', c: 'c1' },
  { id: '2', a: 'a2', b: 'b2', c: 'c2' },
  { id: '3', a: 'a3', b: 'b3', c: 'c3' },
];

const lastProps = () => mocks.captured[mocks.captured.length - 1];

const emit = (handler: string, event: Record<string, unknown>) => {
  act(() => {
    lastProps()[handler]({ api: mocks.api, ...event });
  });
};

const fakeColumn = (field: string, width: number, hide = false) => ({
  getColDef: () => ({ field, hide }),
  getActualWidth: () => width,
});

const openMenu = () => {
  fireEvent.click(screen.getByLabelText('列显示设置'));
  return screen.getByRole('dialog');
};

afterEach(() => {
  vi.restoreAllMocks();
});

beforeEach(() => {
  mocks.captured.length = 0;
  mocks.api.getAllGridColumns.mockReturnValue([]);
  mocks.api.getAllDisplayedColumns.mockReturnValue([]);
  mocks.api.getColumnState.mockReturnValue([]);
  mocks.api.applyColumnState.mockClear();
  mocks.api.sizeColumnsToFit.mockClear();
});

describe('渲染与列定义', () => {
  it('随 dark 属性切换表格及内置控件的主题', () => {
    const { container, rerender } = render(<VTable columns={columns} data={data} autoHeight={false} />);
    const root = container.firstElementChild!;
    const lightClass = root.className;
    const lightTheme = lastProps().theme;
    rerender(<VTable columns={columns} data={data} autoHeight={false} dark />);
    expect(root.className).not.toBe(lightClass);
    expect(lastProps().theme).not.toBe(lightTheme);
    expect(root).toContainElement(screen.getByLabelText('列显示设置'));
    rerender(<VTable columns={columns} data={data} autoHeight={false} />);
    expect(root.className).toBe(lightClass);
  });

  it('把列传给 AG Grid，并渲染工具栏', () => {
    render(<VTable columns={columns} data={data} />);
    expect(screen.getByTestId('ag-grid')).toBeInTheDocument();
    const defs = lastProps().columnDefs;
    expect(defs.map((def: any) => def.field)).toEqual(['a', 'b', 'c']);
    expect(defs.every((def: any) => typeof def.headerComponent === 'function')).toBe(true);
    expect(defs[1].headerComponentParams.content).toBe('列B');
    expect(lastProps().rowData).toEqual(data);
  });

  it('不把组件自有字段透传给 AG Grid', () => {
    render(
      <VTable
        columns={[{ ...columns[1], priority: 2, headerRender: <span>自定义</span> }]}
        data={data}
      />,
    );
    const def = lastProps().columnDefs[0];
    expect(def.basefield).toBeUndefined();
    expect(def.priority).toBeUndefined();
    expect(def.headerRender).toBeUndefined();
    expect(def.headerComponentParams.content).toBeDefined();
  });

  it('showSequence 时插入固定在左侧的序号列', () => {
    render(<VTable columns={columns} data={data} showSequence />);
    const defs = lastProps().columnDefs;
    expect(defs[0].field).toBe('#');
    expect(defs[0].pinned).toBe('left');
  });

  it('提供 onRowSelect 时启用行选择，否则不启用', () => {
    const { rerender } = render(<VTable columns={columns} data={data} />);
    expect(lastProps().rowSelection).toBeUndefined();
    rerender(<VTable columns={columns} data={data} onRowSelect={() => {}} />);
    expect(lastProps().rowSelection).toMatchObject({ mode: 'multiRow', checkboxes: true });
  });
});

describe('列持久化', () => {
  it('挂载时把解析后的列写入注入的 storage', () => {
    const storage = createMemoryStorage();
    render(<VTable columns={columns} data={data} tableKey="t1" storage={storage} />);
    expect(JSON.parse(storage.getItem('t1') as string)).toEqual([
      { field: 'a', hide: false },
      { field: 'b', basefield: 'B_BASE', hide: false },
      { field: 'c', hide: false },
    ]);
  });

  it('没有 tableKey 时不写 storage', () => {
    const storage = createMemoryStorage();
    const setItem = vi.spyOn(storage, 'setItem');
    render(<VTable columns={columns} data={data} storage={storage} />);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('按缓存的顺序、显隐、宽度渲染', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      't2',
      JSON.stringify([
        { field: 'c', width: 300 },
        { field: 'a', hide: true },
        { field: 'b' },
      ]),
    );
    render(<VTable columns={columns} data={data} tableKey="t2" storage={storage} />);
    const defs = lastProps().columnDefs;
    expect(defs.map((def: any) => def.field)).toEqual(['c', 'a', 'b']);
    expect(defs[0].width).toBe(300);
    expect(defs[1].hide).toBe(true);
  });

  it('字段集合变化时丢弃缓存', () => {
    const storage = createMemoryStorage();
    storage.setItem('t3', JSON.stringify([{ field: 'a' }, { field: 'b' }]));
    render(
      <VTable
        columns={[...columns, { field: 'd', headerName: '列D' }]}
        data={data}
        tableKey="t3"
        storage={storage}
      />,
    );
    expect(lastProps().columnDefs.map((def: any) => def.field)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('persistColumns 为 false 时不读不写', () => {
    const storage = createMemoryStorage();
    storage.setItem('t4', JSON.stringify([{ field: 'c' }]));
    const setItem = vi.spyOn(storage, 'setItem');
    render(
      <VTable columns={columns} data={data} tableKey="t4" storage={storage} persistColumns={false} />,
    );
    expect(lastProps().columnDefs.map((def: any) => def.field)).toEqual(['a', 'b', 'c']);
    expect(setItem).not.toHaveBeenCalled();
  });
});

describe('列显示设置菜单', () => {
  it('隐藏列：写回 storage 并回调 onSaveColumnSetting，子集变化不触发 onColumnChange', () => {
    const storage = createMemoryStorage();
    const onColumnChange = vi.fn();
    const onSaveColumnSetting = vi.fn();
    render(
      <VTable
        columns={columns}
        data={data}
        tableKey="t5"
        storage={storage}
        onColumnChange={onColumnChange}
        onSaveColumnSetting={onSaveColumnSetting}
      />,
    );

    const dialog = openMenu();
    fireEvent.click(within(dialog).getByRole('checkbox', { name: '列B' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '确认' }));

    expect(onSaveColumnSetting).toHaveBeenCalledTimes(1);
    expect(onColumnChange).not.toHaveBeenCalled();
    const persisted = JSON.parse(storage.getItem('t5') as string);
    expect(persisted.find((item: any) => item.field === 'b').hide).toBe(true);
    expect(lastProps().columnDefs.find((def: any) => def.field === 'b').hide).toBe(true);
  });

  it('重新显示此前隐藏的列时触发 onColumnChange，并使用 basefield', () => {
    const storage = createMemoryStorage();
    storage.setItem('t6', JSON.stringify([{ field: 'a' }, { field: 'b', hide: true }, { field: 'c' }]));
    const onColumnChange = vi.fn();
    render(
      <VTable
        columns={columns}
        data={data}
        tableKey="t6"
        storage={storage}
        onColumnChange={onColumnChange}
      />,
    );

    const dialog = openMenu();
    fireEvent.click(within(dialog).getByRole('checkbox', { name: '列B' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '确认' }));

    expect(onColumnChange).toHaveBeenCalledWith(['a', 'B_BASE', 'c']);
  });

  it('alwaysNotifyColumnChange 时子集变化也触发', () => {
    const onColumnChange = vi.fn();
    render(
      <VTable
        columns={columns}
        data={data}
        onColumnChange={onColumnChange}
        alwaysNotifyColumnChange
      />,
    );
    const dialog = openMenu();
    fireEvent.click(within(dialog).getByRole('checkbox', { name: '列C' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '确认' }));
    expect(onColumnChange).toHaveBeenCalledWith(['a', 'B_BASE']);
  });

  it('固定列在菜单里不可取消', () => {
    render(
      <VTable
        columns={[{ ...columns[0], pinned: 'left' }, columns[1], columns[2]]}
        data={data}
      />,
    );
    const dialog = openMenu();
    expect(within(dialog).getByRole('checkbox', { name: '列A' })).toBeDisabled();
  });

  it('重置回到 defaultShowCols', () => {
    const onColumnChange = vi.fn();
    render(
      <VTable
        columns={columns}
        data={data}
        defaultShowCols={['a']}
        onColumnChange={onColumnChange}
        alwaysNotifyColumnChange
      />,
    );
    expect(lastProps().columnDefs.map((def: any) => def.hide)).toEqual([false, true, true]);

    const dialog = openMenu();
    fireEvent.click(within(dialog).getByRole('button', { name: '重置' }));

    expect(lastProps().columnDefs.map((def: any) => def.hide)).toEqual([false, true, true]);
    expect(onColumnChange).toHaveBeenCalledWith(['a']);
  });

  it('persistColumns 为 false 时重置交给 onResetColumnSetting', () => {
    const onResetColumnSetting = vi.fn();
    render(
      <VTable
        columns={columns}
        data={data}
        persistColumns={false}
        onResetColumnSetting={onResetColumnSetting}
      />,
    );
    const dialog = openMenu();
    fireEvent.click(within(dialog).getByRole('button', { name: '重置' }));
    expect(onResetColumnSetting).toHaveBeenCalledTimes(1);
  });
});

describe('AG Grid 事件', () => {
  it('排序变化上报字段、方向与列定义', () => {
    const onSortChange = vi.fn();
    render(<VTable columns={columns} data={data} onSortChange={onSortChange} />);
    mocks.api.getColumnState.mockReturnValue([{ colId: 'b', sort: 'desc' }]);
    emit('onSortChanged', { source: 'uiColumnSorted' });
    expect(onSortChange).toHaveBeenCalledWith('b', 'desc', expect.objectContaining({ field: 'b' }));
  });

  it('非用户操作触发的排序不上报', () => {
    const onSortChange = vi.fn();
    render(<VTable columns={columns} data={data} onSortChange={onSortChange} />);
    mocks.api.getColumnState.mockReturnValue([{ colId: 'b', sort: 'desc' }]);
    emit('onSortChanged', { source: 'api' });
    expect(onSortChange).not.toHaveBeenCalled();
  });

  it('行选择回调带上行 id 与选中状态', () => {
    const onRowSelect = vi.fn();
    render(<VTable columns={columns} data={data} onRowSelect={onRowSelect} />);
    emit('onRowSelected', {
      data: data[1],
      node: { id: 'row-2', isSelected: () => true },
    });
    expect(onRowSelect).toHaveBeenCalledWith({ ...data[1], id: 'row-2', selected: true });
  });

  it('列拖拽完成后更新持久化并回调', () => {
    const storage = createMemoryStorage();
    const onColumnMoved = vi.fn();
    render(
      <VTable
        columns={columns}
        data={data}
        tableKey="t7"
        storage={storage}
        onColumnMoved={onColumnMoved}
      />,
    );
    mocks.api.getAllGridColumns.mockReturnValue([
      fakeColumn('c', 100),
      fakeColumn('a', 120),
      fakeColumn('b', 80),
    ]);
    emit('onColumnMoved', { finished: true, source: 'uiColumnDragged' });

    expect(onColumnMoved).toHaveBeenCalledTimes(1);
    expect(JSON.parse(storage.getItem('t7') as string).map((item: any) => item.field)).toEqual([
      'c',
      'a',
      'b',
    ]);
    expect(lastProps().columnDefs.map((def: any) => def.field)).toEqual(['c', 'a', 'b']);
  });

  it('拖拽未完成时不落库', () => {
    const onColumnMoved = vi.fn();
    render(<VTable columns={columns} data={data} onColumnMoved={onColumnMoved} />);
    mocks.api.getAllGridColumns.mockReturnValue([fakeColumn('a', 100)]);
    emit('onColumnMoved', { finished: false, source: 'uiColumnDragged' });
    expect(onColumnMoved).not.toHaveBeenCalled();
  });

  it('用户拖拽列宽后（防抖）更新持久化并回调', () => {
    vi.useFakeTimers();
    const storage = createMemoryStorage();
    const onColumnResized = vi.fn();
    render(
      <VTable
        columns={columns}
        data={data}
        tableKey="t8"
        storage={storage}
        onColumnResized={onColumnResized}
      />,
    );
    mocks.api.getAllGridColumns.mockReturnValue([
      fakeColumn('a', 260),
      fakeColumn('b', 100),
      fakeColumn('c', 100),
    ]);
    emit('onColumnResized', { source: 'uiColumnResized' });
    expect(onColumnResized).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(120);
    });
    expect(onColumnResized).toHaveBeenCalledTimes(1);
    expect(JSON.parse(storage.getItem('t8') as string)[0].width).toBe(260);
    vi.useRealTimers();
  });

  it('gridReady 时应用默认排序，并在列宽不足容器时撑满', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 400,
      height: 0,
      top: 0,
      left: 0,
      right: 400,
      bottom: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
    render(<VTable columns={columns} data={data} defaultSortField="a" />);
    mocks.api.getAllDisplayedColumns.mockReturnValue([fakeColumn('a', 100)]);
    emit('onGridReady', {});
    expect(mocks.api.applyColumnState).toHaveBeenCalledWith({
      state: [{ colId: 'a', sort: 'desc' }],
    });
    expect(mocks.api.sizeColumnsToFit).toHaveBeenCalled();

    // 列宽已超过容器时不再撑满
    mocks.api.sizeColumnsToFit.mockClear();
    mocks.api.getAllDisplayedColumns.mockReturnValue([fakeColumn('a', 900)]);
    emit('onGridReady', {});
    expect(mocks.api.sizeColumnsToFit).not.toHaveBeenCalled();
  });

  it('容器宽度未知时不撑满', () => {
    render(<VTable columns={columns} data={data} />);
    mocks.api.getAllDisplayedColumns.mockReturnValue([fakeColumn('a', 100)]);
    emit('onGridReady', {});
    expect(mocks.api.sizeColumnsToFit).not.toHaveBeenCalled();
  });
});

describe('分页与数据', () => {
  it('没有 onPageChange 时在前端切片', () => {
    render(
      <VTable columns={columns} data={data} pagination={{ total: 3, pageSize: 2, current: 1 }} />,
    );
    expect(lastProps().rowData).toEqual(data.slice(0, 2));
    expect(screen.getByText('共 3 条')).toBeInTheDocument();
  });

  it('点击下一页切换内部页码', () => {
    render(
      <VTable columns={columns} data={data} pagination={{ total: 3, pageSize: 2, current: 1 }} />,
    );
    fireEvent.click(screen.getByRole('button', { name: '下一页' }));
    expect(lastProps().rowData).toEqual(data.slice(2));
  });

  it('提供 onPageChange 时不切片，并把翻页交给外部', () => {
    const onPageChange = vi.fn();
    render(
      <VTable
        columns={columns}
        data={data}
        pagination={{ total: 30, pageSize: 2, current: 1 }}
        onPageChange={onPageChange}
      />,
    );
    expect(lastProps().rowData).toEqual(data);
    fireEvent.click(screen.getByRole('button', { name: '下一页' }));
    expect(onPageChange).toHaveBeenCalledWith(2, 2);
  });

  it('加载中保留上一份数据', () => {
    const { rerender } = render(<VTable columns={columns} data={data} loading={false} />);
    expect(lastProps().rowData).toEqual(data);
    rerender(<VTable columns={columns} data={[data[0]]} loading />);
    expect(lastProps().rowData).toEqual(data);
    rerender(<VTable columns={columns} data={[data[0]]} loading={false} />);
    expect(lastProps().rowData).toEqual([data[0]]);
  });
});
