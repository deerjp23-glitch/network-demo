import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

const menuPackages = new Set(['@network-demo/menu-monitor', '@network-demo/menu-config']);
const componentPackages = new Set([
  'react-editable-tabs',
  'react-echarts-line',
  'react-v-table',
]);
const allowedSubpaths = new Map([
  ['@network-demo/shared', new Set(['.'])],
  ['@network-demo/shell', new Set(['.'])],
  ['@network-demo/menu-monitor', new Set(['.'])],
  ['@network-demo/menu-config', new Set(['.'])],
  ['react-editable-tabs', new Set(['.', './style.css'])],
  ['react-echarts-line', new Set(['.', './core', './assets/*', './package.json'])],
  ['react-v-table', new Set(['.', './style.css'])],
]);

function findPackageDir(filePath) {
  let dir = path.dirname(filePath);
  while (dir.startsWith(rootDir) && dir !== rootDir) {
    if (existsSync(path.join(dir, 'package.json'))) return dir;
    dir = path.dirname(dir);
  }
  return null;
}

function parseBare(spec) {
  if (spec.startsWith('@')) {
    const [scope, name, ...rest] = spec.split('/');
    return { name: `${scope}/${name}`, subpath: rest.length ? `./${rest.join('/')}` : '.' };
  }
  const [name, ...rest] = spec.split('/');
  return { name, subpath: rest.length ? `./${rest.join('/')}` : '.' };
}

const boundaries = {
  rules: {
    'no-relative-cross-package': {
      meta: { type: 'problem', messages: { cross: '禁止跨包相对路径 import（R2）：{{spec}}' } },
      create(context) {
        const pkgDir = findPackageDir(context.filename);
        const check = (node) => {
          const spec = node.source?.value;
          if (typeof spec !== 'string' || !spec.startsWith('.')) return;
          const target = path.resolve(path.dirname(context.filename), spec);
          if (pkgDir && !target.startsWith(pkgDir + path.sep)) {
            context.report({ node, messageId: 'cross', data: { spec } });
          }
        };
        return {
          ImportDeclaration: check,
          ExportNamedDeclaration: check,
          ExportAllDeclaration: check,
        };
      },
    },

    'no-deep-import': {
      meta: { type: 'problem', messages: { deep: '只能 import exports 暴露的子路径（R3）：{{spec}}' } },
      create(context) {
        const check = (node) => {
          const spec = node.source?.value;
          if (typeof spec !== 'string' || spec.startsWith('.') || spec.startsWith('/')) return;
          const { name, subpath } = parseBare(spec);
          const allowed = allowedSubpaths.get(name);
          if (!allowed || allowed.has(subpath)) return;
          context.report({ node, messageId: 'deep', data: { spec } });
        };
        return {
          ImportDeclaration: check,
          ExportNamedDeclaration: check,
          ExportAllDeclaration: check,
        };
      },
    },

    'no-forbidden-dependency': {
      meta: {
        type: 'problem',
        messages: {
          menu: '菜单包之间、菜单包与 shell 之间禁止互相依赖（§3）：{{spec}}',
          component: '组件包与 shared 禁止依赖菜单 / shell（§3）：{{spec}}',
          module: '模块之间禁止互相 import（R27）：{{spec}}',
        },
      },
      create(context) {
        const file = context.filename;
        const pkgDir = findPackageDir(file);
        const pkgName = pkgDir ? path.basename(pkgDir) : '';
        const isMenu = pkgName.startsWith('menu-');
        const isComponent = componentPackages.has(pkgName) || pkgName === 'shared';
        const moduleMatch = file.match(/\/src\/modules\/([^/]+)\//);
        const check = (node) => {
          const spec = node.source?.value;
          if (typeof spec !== 'string') return;
          if (spec.startsWith('.')) {
            if (!moduleMatch) return;
            const target = path.resolve(path.dirname(file), spec);
            const targetMatch = target.match(/\/src\/modules\/([^/]+)\//);
            if (targetMatch && targetMatch[1] !== moduleMatch[1]) {
              context.report({ node, messageId: 'module', data: { spec } });
            }
            return;
          }
          const { name } = parseBare(spec);
          if (isMenu && (menuPackages.has(name) || name === '@network-demo/shell')) {
            context.report({ node, messageId: 'menu', data: { spec } });
          }
          if (isComponent && (menuPackages.has(name) || name === '@network-demo/shell')) {
            context.report({ node, messageId: 'component', data: { spec } });
          }
        };
        return {
          ImportDeclaration: check,
          ExportNamedDeclaration: check,
          ExportAllDeclaration: check,
        };
      },
    },
  },
};

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', '**/assets/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: { boundaries, 'react-hooks': reactHooks },
    rules: {
      'boundaries/no-relative-cross-package': 'error',
      'boundaries/no-deep-import': 'error',
      'boundaries/no-forbidden-dependency': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      // 组件原仓库的取值：echarts-line 是 warn，v-table 测试里直接关掉
      '@typescript-eslint/no-explicit-any': 'warn',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    // 测试里 mock 组件 props / api，用 any 表达被截获的动态结构
    files: ['**/tests/**/*.{ts,tsx}', '**/*.test.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: { globals: { ...globals.node } },
  },
);
