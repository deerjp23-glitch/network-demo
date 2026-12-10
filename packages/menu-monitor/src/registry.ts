import type { ComponentType } from 'react';
import type { MenuModule, ModuleConfig, PageLoader } from './types';

const configs = import.meta.glob<{ default: ModuleConfig }>('./modules/*/module.config.ts', {
  eager: true,
});
const pages = import.meta.glob<{ default: ComponentType }>(
  './modules/*/index.tsx',
);

export const modules: MenuModule[] = Object.entries(configs)
  .map(([path, mod]) => {
    const config = mod.default;
    const load = pages[path.replace('module.config.ts', 'index.tsx')] as PageLoader | undefined;
    if (!load) throw new Error(`[menu-monitor] 模块 ${config.id} 缺少 index.tsx`);
    return { ...config, load };
  })
  .sort((a, b) => a.order - b.order);
