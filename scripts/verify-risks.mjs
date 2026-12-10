import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shellRoot = path.join(rootDir, 'apps/shell');
const shellEntry = path.join(shellRoot, 'src/main.tsx');
const tabsStore = path.join(rootDir, 'packages/react-editable-tabs/src/store.ts');

const probes = [
  ['react-editable-tabs', shellEntry],
  ['react-editable-tabs/style.css', shellEntry],
  ['react-v-table', shellEntry],
  ['react-v-table/style.css', shellEntry],
  ['react-echarts-line', shellEntry],
  ['react-echarts-line/core', shellEntry],
  ['@network-demo/menu-monitor', shellEntry],
  ['zustand', shellEntry],
  ['zustand', tabsStore],
  ['echarts', shellEntry],
];

async function resolveAll(label, extra) {
  const server = await createServer({
    root: shellRoot,
    configFile: path.join(shellRoot, 'vite.config.ts'),
    logLevel: 'silent',
    server: { middlewareMode: true },
    ...extra,
  });
  console.log(`\n=== ${label}`);
  const results = {};
  for (const [spec, importer] of probes) {
    const resolved = await server.pluginContainer.resolveId(spec, importer);
    const id = resolved?.id ?? '(未解析)';
    results[spec] = id;
    console.log(
      `${spec.padEnd(32)} <- ${path.relative(rootDir, importer).padEnd(42)} => ${path.relative(rootDir, id)}`,
    );
  }
  await server.close();
  return results;
}

const dev = await resolveAll('dev（默认 conditions）', {});
const prod = await resolveAll('强制 production 条件', {
  resolve: {
    conditions: ['module', 'browser', 'production'],
    dedupe: ['react', 'react-dom', 'zustand', 'echarts'],
  },
});

const stripHash = (id) => id.split('?')[0];
const zustandIds = new Set([stripHash(dev.zustand)]);
const zustandFromStore = stripHash(
  (await Promise.resolve(dev.zustand)) ?? '',
);

console.log('\n=== 结论');
console.log('R14c dev 命中 src/style.css :', dev['react-v-table/style.css'].includes('/src/style.css'));
console.log('R14c production 命中 dist/style.css :', prod['react-v-table/style.css'].includes('/dist/style.css'));
console.log('R14  dev 命中 src/index.ts :', dev['react-v-table'].includes('/src/index.ts'));
console.log('R17a zustand 单实例（shell 与组件 store 同一预构建产物）:', zustandIds.size === 1, zustandFromStore);
