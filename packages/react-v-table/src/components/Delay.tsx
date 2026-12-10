import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';

export interface DelayProps {
  /** 延迟多久才显示，单位 ms；0 表示立即显示 */
  wait?: number;
  /** 渲染内容，参数为已等待秒数 */
  render?: (waitedSeconds: number) => ReactNode;
}

/** 延迟渲染，并在等待期间每秒回调一次已等待秒数 */
export default function Delay({ wait = 3000, render }: DelayProps) {
  const [visible, setVisible] = useState(wait <= 0);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    setVisible(wait <= 0);
    setSeconds(0);
    if (wait <= 0) return;
    const timer = setTimeout(() => setVisible(true), wait);
    return () => clearTimeout(timer);
  }, [wait]);

  useEffect(() => {
    if (!visible) return;
    const timer = setInterval(() => setSeconds((prev) => prev + 1), 1000);
    return () => clearInterval(timer);
  }, [visible]);

  if (!visible) return null;
  return <>{render?.(seconds) ?? null}</>;
}
