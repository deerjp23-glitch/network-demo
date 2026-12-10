import { useMemo } from 'react';
import { VTable } from 'react-v-table';
import type { VTableColumn } from 'react-v-table';
import { createLocalStorage } from '@network-demo/shared';
import { fetchDevices } from './api';
import type { DeviceRow } from './api';

const storage = createLocalStorage('menu-monitor');

const columns: VTableColumn<DeviceRow>[] = [
  { field: 'name', headerName: '设备名' },
  { field: 'ip', headerName: 'IP' },
  { field: 'status', headerName: '状态' },
  { field: 'cpu', headerName: 'CPU %' },
];

export default function DevicesPage() {
  const data = useMemo(() => fetchDevices(), []);

  return (
    <section style={{ padding: 16, height: '100%' }}>
      <VTable columns={columns} data={data} tableKey="devices" storage={storage} />
    </section>
  );
}
