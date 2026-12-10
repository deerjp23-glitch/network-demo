export interface BasicConfig {
  siteName: string;
  refreshSeconds: number;
  alertEmail: string;
}

/** 骨架阶段用内存 mock；接真实接口时换成 shared 的 http 客户端 */
let current: BasicConfig = {
  siteName: 'network-demo',
  refreshSeconds: 30,
  alertEmail: 'ops@example.com',
};

export function loadBasicConfig(): BasicConfig {
  return { ...current };
}

export function saveBasicConfig(next: BasicConfig): BasicConfig {
  current = { ...next };
  return { ...current };
}
