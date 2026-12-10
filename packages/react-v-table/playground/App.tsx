import { useMemo, useState } from 'react';
import type { VTableColumn } from 'react-v-table';
import { VTable } from 'react-v-table';

interface Row {
  id: string;
  name: string;
  group: string;
  score: number;
  status: string;
  updatedAt: string;
}

const GROUPS = ['分组1', '分组2', '分组3', '分组4'];
const STATUS = ['正常', '告警', '离线'];
const PAGE_SIZE = 20;

function createRows(count: number): Row[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `row-${index + 1}`,
    name: `测试项 ${index + 1}`,
    group: GROUPS[index % GROUPS.length],
    score: (index * 37) % 100,
    status: STATUS[index % STATUS.length],
    updatedAt: `2026-01-${String((index % 28) + 1).padStart(2, '0')} 10:00`,
  }));
}

export default function App() {
  const [rows] = useState(() => createRows(1000));
  const [loading, setLoading] = useState(false);
  const [dark, setDark] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  const push = (message: string) => setLog((prev) => [message, ...prev].slice(0, 5));

  const columns = useMemo<VTableColumn<Row>[]>(
    () => [
      { field: 'id', headerName: '编号', pinned: 'left', width: 130, priority: 1 },
      { field: 'name', headerName: '名称', sortable: true, priority: 2 },
      { field: 'group', headerName: '分组', sortable: true, priority: 3 },
      {
        field: 'score',
        headerName: '分数',
        sortable: true,
        width: 100,
        cellRenderer: (params) => <b>{String(params.value ?? '-')}</b>,
      },
      {
        field: 'status',
        headerName: '状态',
        cellRenderer: (params) => (
          <span className={`tag tag-${String(params.value)}`}>{String(params.value)}</span>
        ),
      },
      { field: 'updatedAt', headerName: '更新时间', headerRender: <span>更新时间 ⏱</span> },
    ],
    [],
  );

  const extraTool = (
    <div className="toolbar-demo">
      <button type="button" onClick={() => setLoading((prev) => !prev)}>
        {loading ? '结束加载' : '模拟加载'}
      </button>
      <button
        type="button"
        onClick={() => {
          setDark((prev) => {
            document.body.classList.toggle('dark', !prev);
            return !prev;
          });
        }}
      >
        切换深色
      </button>
      <ul className="log">
        {log.map((item, index) => (
          <li key={`${index}-${item}`}>{item}</li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="page">
      <h1 className="page-title">react-v-table demo</h1>
      <VTable<Row>
        columns={columns}
        data={rows}
        tableKey="demo-table"
        storage={window.localStorage}
        showSequence
        getRowId={(row) => row.id}
        pagination={{ total: rows.length, pageSize: PAGE_SIZE, current: 1 }}
        loading={loading}
        loadingTipContent={(seconds) => <span>已等待 {seconds} 秒</span>}
        extraTool={extraTool}
        dark={dark}
        onSortChange={(field, direction) => push(`排序：${field} ${direction}`)}
        onRowSelect={(row) => push(`选择：${row.id} ${row.selected ? '选中' : '取消'}`)}
        onColumnChange={(fields) => push(`列变化：${fields.join(',')}`)}
        onColumnMoved={({ columns: next }) =>
          push(`列顺序：${next.map((item) => item.field).join('>')}`)
        }
        onColumnResized={({ columns: next }) =>
          push(`列宽：${next.map((item) => `${item.field}=${item.width}`).join(' ')}`)
        }
      />
    </div>
  );
}
