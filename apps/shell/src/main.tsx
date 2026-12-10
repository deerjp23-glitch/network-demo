import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

// 部署在子路径（GitHub Pages 项目站点）时，base 由构建参数给出；本地开发保持 '/'
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';
import App from './App';
import 'react-editable-tabs/style.css';
import 'react-v-table/style.css';

const container = document.getElementById('root');
if (!container) throw new Error('#root not found');

createRoot(container).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
