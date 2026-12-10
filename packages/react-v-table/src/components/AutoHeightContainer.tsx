import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { cx } from '../pure';
import styles from './AutoHeightContainer.module.css';

export interface AutoHeightContainerProps {
  /** 是否按视口高度自动计算内容区高度 */
  autoHeight?: boolean;
  /** 距离页面底部的偏移量 */
  bottom?: number;
  header?: ReactNode;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

const BOTTOM_MARGIN = 10;

/** 顶部工具栏 + 自适应高度的内容区 */
export default function AutoHeightContainer({
  autoHeight = false,
  bottom = 0,
  header,
  children,
  className,
  style,
}: AutoHeightContainerProps) {
  const [headerHeight, setHeaderHeight] = useState<number | undefined>(undefined);
  const [contentHeight, setContentHeight] = useState<number | undefined>(undefined);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!autoHeight) return;
    const el = headerRef.current;
    if (!el) return;
    setHeaderHeight(el.getBoundingClientRect().height);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setHeaderHeight(entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [autoHeight]);

  useEffect(() => {
    if (!autoHeight || headerHeight === undefined) return;
    const measure = () => {
      const rect = headerRef.current?.getBoundingClientRect();
      if (!rect) return;
      setContentHeight(
        Math.max(0, window.innerHeight - headerHeight - rect.top - BOTTOM_MARGIN - bottom),
      );
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [autoHeight, bottom, headerHeight]);

  if (!autoHeight) {
    return (
      <div className={cx(styles.container, styles.fill, className)} style={style}>
        {header}
        {children}
      </div>
    );
  }

  return (
    <div className={cx(styles.container, className)} style={style}>
      <div className={styles.header} ref={headerRef}>
        {header}
      </div>
      {contentHeight === undefined ? null : (
        <div className={styles.content} style={{ height: contentHeight }}>
          {children}
        </div>
      )}
    </div>
  );
}
