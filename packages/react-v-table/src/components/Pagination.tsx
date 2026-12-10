import { cx } from '../pure';
import styles from './Pagination.module.css';

export interface PaginationProps {
  current: number;
  pageSize: number;
  total: number;
  onChange: (current: number, pageSize: number) => void;
  pageSizeOptions?: number[];
}

/** 极简分页：上一页 / 下一页 / 每页条数 / 总条数 */
export default function Pagination({
  current,
  pageSize,
  total,
  onChange,
  pageSizeOptions = [10, 20, 50, 100],
}: PaginationProps) {
  const pageCount = pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1;
  const safeCurrent = Math.min(Math.max(1, current), pageCount);

  const go = (next: number) => {
    if (next < 1 || next > pageCount || next === safeCurrent) return;
    onChange(next, pageSize);
  };

  return (
    <div className={styles.pagination}>
      <span className={styles.total}>共 {total} 条</span>
      <button type="button" disabled={safeCurrent <= 1} onClick={() => go(safeCurrent - 1)}>
        上一页
      </button>
      <span className={styles.page}>
        {safeCurrent} / {pageCount}
      </span>
      <button
        type="button"
        disabled={safeCurrent >= pageCount}
        onClick={() => go(safeCurrent + 1)}
      >
        下一页
      </button>
      <select
        className={styles.size}
        value={pageSize}
        aria-label="每页条数"
        onChange={(event) => onChange(1, Number(event.target.value))}
      >
        {pageSizeOptions.map((option) => (
          <option key={option} value={option}>
            {option} 条/页
          </option>
        ))}
      </select>
      <span className={cx(styles.spacer)} />
    </div>
  );
}
