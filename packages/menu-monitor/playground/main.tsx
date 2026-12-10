import { StrictMode, Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { meta } from '../src/meta';
import { modules } from '../src/registry';
import { routes } from '../src/routes';
import 'react-v-table/style.css';

function App() {
  const [id, setId] = useState(modules[0]?.id ?? '');
  const current = routes.find((route) => route.module.id === id);
  const Component = current?.Component;

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <nav style={{ width: 200, padding: 12, borderRight: '1px solid #e3e6ec' }}>
        <h1 style={{ fontSize: 14 }}>{meta.title}</h1>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {modules.map((module) => (
            <li key={module.id}>
              <button
                type="button"
                aria-pressed={module.id === id}
                onClick={() => setId(module.id)}
              >
                {module.title}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <main style={{ flex: 1, minWidth: 0 }}>
        <Suspense fallback={<p style={{ padding: 16 }}>加载中…</p>}>
          {Component ? <Component /> : null}
        </Suspense>
      </main>
    </div>
  );
}

const container = document.getElementById('root');
if (!container) throw new Error('#root not found');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
