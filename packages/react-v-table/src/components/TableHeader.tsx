import type { IHeaderParams } from 'ag-grid-community';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { cx, nextSortDirection, normalizeSort } from '../pure';
import type { SortDirection } from '../types';
import styles from './TableHeader.module.css';

export interface TableHeaderParams extends IHeaderParams {
  content: ReactNode;
}

/**
 * 自定义表头：内容 + 排序按钮。
 * 排序用原生监听器处理并阻止冒泡，避免与 AG Grid 表头单元格的触摸排序重复触发。
 */
export default function TableHeader(props: TableHeaderParams) {
  const { column, enableSorting, content } = props;
  const [sort, setSort] = useState<SortDirection | null>(() => normalizeSort(column.getSort()));
  const buttonRef = useRef<HTMLButtonElement>(null);

  const latest = useRef({ sort, enableSorting, setSort: props.setSort });
  latest.current = { sort, enableSorting, setSort: props.setSort };

  useEffect(() => {
    const sync = () => setSort(normalizeSort(column.getSort()));
    column.addEventListener('sortChanged', sync);
    sync();
    return () => column.removeEventListener('sortChanged', sync);
  }, [column]);

  useEffect(() => {
    const el = buttonRef.current;
    if (!el) return;

    const onClick = (event: Event) => {
      event.stopPropagation();
      event.preventDefault();
      if (!latest.current.enableSorting) return;
      latest.current.setSort(nextSortDirection(latest.current.sort));
    };
    const stop = (event: Event) => event.stopPropagation();

    el.addEventListener('click', onClick);
    el.addEventListener('mousedown', stop);
    el.addEventListener('touchstart', stop);
    el.addEventListener('touchend', stop);
    return () => {
      el.removeEventListener('click', onClick);
      el.removeEventListener('mousedown', stop);
      el.removeEventListener('touchstart', stop);
      el.removeEventListener('touchend', stop);
    };
  }, []);

  return (
    <div className={styles.header}>
      <div className={styles.content}>{content}</div>
      {enableSorting ? (
        <button
          ref={buttonRef}
          type="button"
          className={styles.sorter}
          aria-label="切换排序"
          data-sort={sort ?? 'none'}
        >
          <span className={cx(styles.caret, styles.up, sort === 'asc' && styles.active)} />
          <span className={cx(styles.caret, styles.down, sort === 'desc' && styles.active)} />
        </button>
      ) : null}
    </div>
  );
}
