import { describe, expect, it } from 'vitest';
import { createMemoryStorage } from './storage';

describe('createMemoryStorage', () => {
  it('读写与缺省值', () => {
    const storage = createMemoryStorage();
    expect(storage.getItem('missing')).toBeNull();
    storage.setItem('k', 'v');
    expect(storage.getItem('k')).toBe('v');
  });
});
