import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { EditTabs, useEditTabsStore } from 'react-editable-tabs';
import { menus } from './app/menus';
import { nextPathForActiveKey, syncTabFromPath } from './app/tabSync';
import { tabStore } from './app/tabs';
import './sidebar.css';

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const panes = useEditTabsStore(tabStore, (state) => state.panes);
  const activeKey = useEditTabsStore(tabStore, (state) => state.activeKey);
  const prevActiveKey = useRef<string | null>(activeKey);

  // URL → tab（R31）：只改 store，不跳转
  useEffect(() => {
    const { redirect } = syncTabFromPath(tabStore, location.pathname);
    if (redirect) navigate(redirect, { replace: true });
  }, [location.pathname, navigate]);

  // tab → URL（R31）：只有 activeKey 真的变了才同步。
  // 否则会拿上一帧的 activeKey 把菜单点击刚发起的跳转顶回去。
  useEffect(() => {
    const previous = prevActiveKey.current;
    prevActiveKey.current = activeKey;
    const next = nextPathForActiveKey(tabStore, previous, activeKey, location.pathname);
    if (next) navigate(next);
  }, [panes, activeKey, location.pathname, navigate]);

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <aside className="sidebar">
        <h1 style={{ fontSize: 16, margin: '0 0 16px' }}>network-demo</h1>
        {menus.map((menu) => (
          <section key={menu.meta.id} style={{ marginBottom: 16 }}>
            <h2 className="sidebar__heading">{menu.meta.title}</h2>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {menu.routes.map((route) => (
                <li key={route.path}>
                  <button
                    type="button"
                    aria-current={location.pathname === route.path}
                    onClick={() => navigate(route.path)}
                    className="sidebar__link"
                  >
                    {route.module.title}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </aside>
      <main style={{ flex: 1, minWidth: 0 }}>
        <EditTabs store={tabStore} showSettingTool={false}/>
      </main>
    </div>
  );
}
