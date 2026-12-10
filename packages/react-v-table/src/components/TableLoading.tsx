import type { ReactNode } from 'react';
import Delay from './Delay';
import styles from './TableLoading.module.css';

export interface TableLoadingProps {
  loadingTipContent?: (waitedSeconds: number) => ReactNode;
}

/** 加载遮罩内容：转圈 + 延迟提示 */
export default function TableLoading({ loadingTipContent }: TableLoadingProps) {
  return (
    <div className={styles.loading}>
      <span className={styles.spinner} aria-hidden="true" />
      <Delay render={loadingTipContent} />
    </div>
  );
}
