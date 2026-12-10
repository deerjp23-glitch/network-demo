import { describe, expect, it, vi } from 'vitest';
import {
  SEQUENCE_FIELD,
  buildSequenceColumn,
  computeDisplayedWidth,
  createMemoryStorage,
  cx,
  debounce,
  hasFieldChange,
  nextSortDirection,
  normalizeSort,
  parseColumnCache,
  readColumnCache,
  resolveColumns,
  resolveVisibleFields,
  serializeColumnCache,
  shouldFitColumns,
  slicePage,
  toBaseFields,
  toStorageItems,
} from '../src/pure';
import type { VTableColumn } from '../src/types';

const col = (field: string, extra: Partial<VTableColumn> = {}): VTableColumn => ({
  field,
  headerName: field.toUpperCase(),
  ...extra,
});

describe('cx', () => {
  it('过滤空值后拼接', () => {
    expect(cx('a', false, null, undefined, 'b')).toBe('a b');
    expect(cx()).toBe('');
  });
});

describe('createMemoryStorage', () => {
  it('读写闭环，未写入返回 null', () => {
    const storage = createMemoryStorage();
    expect(storage.getItem('k')).toBeNull();
    storage.setItem('k', 'v');
    expect(storage.getItem('k')).toBe('v');
  });
});

describe('parseColumnCache', () => {
  it('空值 / 非法 JSON / 非数组 / 空数组都返回 null', () => {
    expect(parseColumnCache(null)).toBeNull();
    expect(parseColumnCache('')).toBeNull();
    expect(parseColumnCache('{')).toBeNull();
    expect(parseColumnCache('{"a":1}')).toBeNull();
    expect(parseColumnCache('[]')).toBeNull();
  });

  it('过滤非法项与序号列', () => {
    const raw = JSON.stringify([
      { field: 'a', width: 100, hide: true },
      { field: SEQUENCE_FIELD },
      { nope: 1 },
      null,
      { field: 'b' },
    ]);
    expect(parseColumnCache(raw)).toEqual([
      { field: 'a', width: 100, hide: true },
      { field: 'b' },
    ]);
  });
});

describe('serializeColumnCache', () => {
  it('不写入序号列，字段固定为四项', () => {
    const json = serializeColumnCache([
      { field: SEQUENCE_FIELD, width: 1 },
      { field: 'a', basefield: 'A', width: 120, hide: false },
    ]);
    expect(JSON.parse(json)).toEqual([{ field: 'a', basefield: 'A', width: 120, hide: false }]);
  });

  it('与 parseColumnCache 往返一致', () => {
    const items = [{ field: 'a', width: 80, hide: true }];
    expect(parseColumnCache(serializeColumnCache(items))).toEqual(items);
  });
});

describe('readColumnCache', () => {
  it('从注入的 storage 读取', () => {
    const storage = createMemoryStorage();
    storage.setItem('t', JSON.stringify([{ field: 'a' }]));
    expect(readColumnCache(storage, 't')).toEqual([{ field: 'a' }]);
    expect(readColumnCache(storage, 'missing')).toBeNull();
  });
});

describe('hasFieldChange', () => {
  it('新增、删除、长度不同都算变化', () => {
    expect(hasFieldChange(['a', 'b'], ['a', 'b'])).toBe(false);
    expect(hasFieldChange(['a', 'b'], ['b', 'a'])).toBe(false);
    expect(hasFieldChange(['a', 'b', 'c'], ['a', 'b'])).toBe(true);
    expect(hasFieldChange(['a'], ['a', 'b'])).toBe(true);
  });
});

describe('resolveColumns', () => {
  const columns = [col('a'), col('b'), col('c')];

  it('没有用户态时返回全部可见的副本', () => {
    const result = resolveColumns({ columns, state: null });
    expect(result.map((item) => item.field)).toEqual(['a', 'b', 'c']);
    expect(result.every((item) => item.hide !== true)).toBe(true);
    expect(result[0]).not.toBe(columns[0]);
  });

  it('没有用户态时按 defaultShowCols 隐藏', () => {
    const result = resolveColumns({ columns, state: null, defaultShowCols: ['a', 'c'] });
    expect(result.map((item) => item.hide)).toEqual([false, true, false]);
  });

  it('字段集合未变时按用户态的顺序、显隐、宽度输出', () => {
    const result = resolveColumns({
      columns,
      state: [
        { field: 'c', width: 300 },
        { field: 'a', hide: true, width: 90 },
        { field: 'b' },
      ],
    });
    expect(result.map((item) => item.field)).toEqual(['c', 'a', 'b']);
    expect(result.map((item) => item.hide)).toEqual([false, true, false]);
    expect(result[0].width).toBe(300);
    expect(result[1].width).toBe(90);
    expect(result[2].width).toBeUndefined();
  });

  it('用户态缺少宽度时回退到列自身宽度', () => {
    const withWidth = [col('a', { width: 111 })];
    const result = resolveColumns({ columns: withWidth, state: [{ field: 'a' }] });
    expect(result[0].width).toBe(111);
  });

  it('字段集合变化时丢弃用户态', () => {
    const result = resolveColumns({
      columns,
      state: [{ field: 'a' }, { field: 'b' }],
      defaultShowCols: ['a'],
    });
    expect(result.map((item) => item.field)).toEqual(['a', 'b', 'c']);
    expect(result.map((item) => item.hide)).toEqual([false, true, true]);
  });

  it('不修改入参', () => {
    const input = [col('a', { width: 100 })];
    const snapshot = JSON.stringify(input);
    resolveColumns({ columns: input, state: [{ field: 'a', width: 200, hide: true }] });
    expect(JSON.stringify(input)).toBe(snapshot);
  });
});

describe('toStorageItems / resolveVisibleFields / toBaseFields', () => {
  const columns = [
    col('a', { basefield: 'A', width: 100 }),
    col('b', { hide: true }),
    col(SEQUENCE_FIELD),
  ];

  it('toStorageItems 排除序号列并规整 hide', () => {
    expect(toStorageItems(columns)).toEqual([
      { field: 'a', basefield: 'A', width: 100, hide: false },
      { field: 'b', basefield: undefined, width: undefined, hide: true },
    ]);
  });

  it('resolveVisibleFields 只返回可见列', () => {
    expect(resolveVisibleFields(columns)).toEqual(['a']);
  });

  it('toBaseFields 优先用 basefield', () => {
    expect(toBaseFields(columns, ['a', 'b'])).toEqual(['A', 'b']);
  });
});

describe('computeDisplayedWidth / shouldFitColumns', () => {
  it('按声明宽度累加可见列，缺省 100', () => {
    expect(computeDisplayedWidth([col('a', { width: 150 }), col('b'), col('c', { hide: true })])).toBe(
      250,
    );
  });

  it('容器宽度为 0 时不撑满', () => {
    expect(shouldFitColumns(100, 0)).toBe(false);
    expect(shouldFitColumns(100, 200)).toBe(true);
    expect(shouldFitColumns(300, 200)).toBe(false);
  });
});

describe('slicePage', () => {
  const data = [1, 2, 3, 4, 5];

  it('按页切片', () => {
    expect(slicePage(data, 1, 2)).toEqual([1, 2]);
    expect(slicePage(data, 2, 2)).toEqual([3, 4]);
    expect(slicePage(data, 3, 2)).toEqual([5]);
    expect(slicePage(data, 4, 2)).toEqual([]);
  });

  it('非法分页参数时原样返回', () => {
    expect(slicePage(data, Number.NaN, 2)).toBe(data);
    expect(slicePage(data, 1, 0)).toBe(data);
    expect(slicePage(undefined, 1, 10)).toEqual([]);
  });
});

describe('排序方向', () => {
  it('未排序 → 降序 → 升序 → 降序', () => {
    expect(nextSortDirection(null)).toBe('desc');
    expect(nextSortDirection(undefined)).toBe('desc');
    expect(nextSortDirection('desc')).toBe('asc');
    expect(nextSortDirection('asc')).toBe('desc');
  });

  it('normalizeSort 只接受 asc / desc', () => {
    expect(normalizeSort('asc')).toBe('asc');
    expect(normalizeSort('desc')).toBe('desc');
    expect(normalizeSort(null)).toBeNull();
    expect(normalizeSort('other')).toBeNull();
  });
});

describe('debounce', () => {
  it('只执行最后一次，可取消', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounce(fn, 100);
    debounced(1);
    debounced(2);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(2);

    debounced(3);
    debounced.cancel();
    vi.advanceTimersByTime(200);
    expect(fn).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

describe('buildSequenceColumn', () => {
  it('固定在左侧且不参与排序与拖拽', () => {
    const seq = buildSequenceColumn();
    expect(seq.field).toBe(SEQUENCE_FIELD);
    expect(seq.pinned).toBe('left');
    expect(seq.sortable).toBe(false);
    expect(seq.resizable).toBe(false);
  });

  it('默认渲染器按行号从 1 开始', () => {
    const seq = buildSequenceColumn();
    const render = seq.cellRenderer as (params: any) => string;
    expect(render({ node: { rowIndex: 0 } })).toBe('1');
    expect(render({ node: { rowIndex: 41 } })).toBe('42');
    expect(render({ node: { rowIndex: null } })).toBe('');
  });

  it('可传入自定义渲染器', () => {
    const custom = () => 'x';
    const seq = buildSequenceColumn(custom);
    expect(seq.cellRenderer).toBe(custom);
  });
});
