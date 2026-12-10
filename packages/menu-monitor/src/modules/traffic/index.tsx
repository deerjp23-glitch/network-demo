import { useMemo, useState } from 'react';
import { ReactECharts } from 'react-echarts-line';
import type { ECOption } from 'react-echarts-line';
import { fetchTrafficSeries } from './api';
import type { TrafficRange } from './api';

const RANGES: TrafficRange[] = ['1h', '24h'];

export default function TrafficPage() {
  const [range, setRange] = useState<TrafficRange>('24h');
  const series = useMemo(() => fetchTrafficSeries(range), [range]);

  const option = useMemo<ECOption>(
    () => ({
      xAxis: { type: 'category', data: series.map((point) => point.time) },
      yAxis: { type: 'value' },
      series: [
        { name: '入向', type: 'line', data: series.map((point) => point.inbound) },
        { name: '出向', type: 'line', data: series.map((point) => point.outbound) },
      ],
    }),
    [series],
  );

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16, height: '100%' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>流量趋势</h2>
        {RANGES.map((item) => (
          <button key={item} type="button" aria-pressed={range === item} onClick={() => setRange(item)}>
            {item}
          </button>
        ))}
      </header>
      <div style={{ flex: 1, minHeight: 320 }}>
        <ReactECharts option={option} theme="light" />
      </div>
    </section>
  );
}
