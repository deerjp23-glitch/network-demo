import { useMemo, useState } from 'react';
import {
  createEditTabsStore,
  EditTabs,
  useEditTabsStore,
  type EditTabsStore,
} from 'react-editable-tabs';

function Panel({ name, detail }: { name: string; detail?: unknown }) {
  return (
    <div>
      <h3>{name}</h3>
      <p>这是「{name}」面板的内容。</p>
      {detail ? <pre>paneDetail: {JSON.stringify(detail)}</pre> : null}
    </div>
  );
}

const tabs = {
  tab1: { title: '测试tab1', defShow: true, disabled: true, content: <Panel name="测试tab1" /> },
  tab2: { title: '测试tab2', defShow: true, content: <Panel name="测试tab2" /> },
  tab3: { title: '测试tab3', defShow: false, content: <Panel name="测试tab3" /> },
  tab4: { title: '测试tab4', defShow: false, content: <Panel name="测试tab4" /> },
};

function Inspector({ store }: { store: EditTabsStore }) {
  const panes = useEditTabsStore(store, (state) => state.panes);
  const activeKey = useEditTabsStore(store, (state) => state.activeKey);
  const shareInfo = useEditTabsStore(store, (state) => state.shareInfo);
  const visibleTabIds = useEditTabsStore(store, (state) => state.visibleTabIds);

  return (
    <pre data-testid="inspector">
      {JSON.stringify(
        {
          panes: panes.map((pane) => ({
            tabId: pane.tabId,
            key: pane.key,
            closable: pane.closable,
            isNewTab: pane.isNewTab ?? false,
          })),
          activeKey,
          shareInfo,
          visibleTabIds,
        },
        null,
        2,
      )}
    </pre>
  );
}

export function App() {
  const store = useMemo(
    () =>
      createEditTabsStore({
        tabs,
        storage: window.localStorage,
        storageKey: 'demo-tabs',
      }),
    [],
  );
  const [log, setLog] = useState<string[]>([]);

  const push = (entry: string) => setLog((items) => [...items, entry]);

  return (
    <div className="demo">
      <h1>react-editable-tabs demo</h1>

      <EditTabs
        store={store}
        showSettingTool
        addable
        height={300}
        onAdd={() => {
          const key = store
            .getState()
            .addPane(
              { ...tabs.tab3, isNewTab: true },
              { tabId: 'tab3', shareInfo: { filter: 'from-add-button' } },
            );
          push(`addPane → ${key}`);
        }}
        onBeforeChange={(next, prev) => push(`onBeforeChange ${prev} → ${next}`)}
      />

      <div className="demo-actions">
        <button
          type="button"
          onClick={() =>
            store
              .getState()
              .addPane(
                { ...tabs.tab4, isNewTab: true, detail: { id: 42 } },
                { tabId: 'tab4', shareInfo: { filter: 'from-store' } },
              )
          }
        >
          组件外新增「测试tab4」
        </button>
        <button type="button" onClick={() => store.getState().clearShareInfo()}>
          清空 shareInfo
        </button>
        <button type="button" onClick={() => store.getState().reset()}>
          重置标签
        </button>
      </div>

      <div className="demo-grid">
        <section>
          <h2>store 状态</h2>
          <Inspector store={store} />
        </section>
        <section>
          <h2>事件日志</h2>
          <ol data-testid="log">
            {log.map((entry, index) => (
              <li key={index}>{entry}</li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
