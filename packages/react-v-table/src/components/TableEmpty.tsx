import styles from './TableEmpty.module.css';

export interface TableEmptyProps {
  /** 兼容 AG Grid overlay 组件参数 */
  height?: number | string;
}

/** 空数据提示 */
export default function TableEmpty({ height }: TableEmptyProps) {
  return (
    <div className={styles.empty} style={height ? { height } : undefined}>
      <span className={styles.icon} aria-hidden="true">
        ∅
      </span>
      <span>暂无数据</span>
    </div>
  );
}
