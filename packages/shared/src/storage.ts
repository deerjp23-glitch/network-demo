/** 注入式键值存储；结构与组件包的 KeyValueStorage 兼容 */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** 内存实现（SSR 安全） */
export function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

/** localStorage 实现；调用时才访问 window，模块加载期安全 */
export function createLocalStorage(prefix = ''): KeyValueStorage {
  const withPrefix = (key: string) => (prefix ? `${prefix}:${key}` : key);
  return {
    getItem: (key) => {
      if (typeof window === 'undefined') return null;
      return window.localStorage.getItem(withPrefix(key));
    },
    setItem: (key, value) => {
      if (typeof window === 'undefined') return;
      window.localStorage.setItem(withPrefix(key), value);
    },
  };
}
