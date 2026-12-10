import { createMemoryStorage, createLocalStorage, tokens } from '../src/index';

const root = document.getElementById('root');
if (!root) throw new Error('#root not found');

const storage = typeof window === 'undefined' ? createMemoryStorage() : createLocalStorage('shared-demo');
storage.setItem('visited', new Date().toISOString());

const box = document.createElement('pre');
box.textContent = JSON.stringify({ tokens, visited: storage.getItem('visited') }, null, 2);
root.append(box);
