export interface DeviceRow {
  id: string;
  name: string;
  ip: string;
  status: 'online' | 'offline';
  cpu: number;
}

/** 骨架阶段用确定性 mock；接真实接口时换成 shared 的 http 客户端 */
export function fetchDevices(count = 200): DeviceRow[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `dev-${index + 1}`,
    name: `设备 ${index + 1}`,
    ip: `10.0.${Math.floor(index / 250)}.${(index % 250) + 1}`,
    status: index % 7 === 0 ? 'offline' : 'online',
    cpu: (index * 13) % 100,
  }));
}
