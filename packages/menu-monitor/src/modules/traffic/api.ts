export type TrafficRange = '1h' | '24h';

export interface TrafficPoint {
  time: string;
  inbound: number;
  outbound: number;
}

/** 骨架阶段用确定性 mock；接真实接口时换成 shared 的 http 客户端 */
export function fetchTrafficSeries(range: TrafficRange): TrafficPoint[] {
  const points = range === '1h' ? 12 : 24;
  return Array.from({ length: points }, (_, index) => {
    const hour = (index + 1) % 24;
    return {
      time: range === '1h' ? `${index * 5}m` : `${String(hour).padStart(2, '0')}:00`,
      inbound: 120 + Math.round(Math.sin(index / 2) * 40) + index * 3,
      outbound: 80 + Math.round(Math.cos(index / 3) * 30) + index * 2,
    };
  });
}
