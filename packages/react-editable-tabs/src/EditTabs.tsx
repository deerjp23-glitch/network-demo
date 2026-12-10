import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { AddIcon, CloseIcon } from './icons';
import { resolveActiveKey, resolveVisiblePanes } from './pure';
import { useEditTabsStore, type EditTabsStore } from './store';
import { TabSettingTool } from './TabSettingTool';
import styles from './EditTabs.module.css';

export interface EditTabsProps {
  /** 由 createEditTabsStore 创建的 store */
  store: EditTabsStore;
  /** 显示 ➕ 新建按钮 */
  addable?: boolean;
  /** 点击 ➕ 的回调；不传则按钮无动作 */
  onAdd?: () => void;
  /** 切换标签前的回调，可用于取消进行中的请求 */
  onBeforeChange?: (nextKey: string, prevKey: string | null) => void;
  /** 显示标签显示设置面板 */
  showSettingTool?: boolean;
  /** 切换后卸载非激活标签的内容（默认保留在 DOM 中，仅隐藏） */
  destroyInactivePane?: boolean;
  /** 标签栏右侧额外内容 */
  extra?: ReactNode;
  /** 固定高度；不传则由父容器决定（根节点 flex 撑满） */
  height?: number | string;
  className?: string;
  style?: CSSProperties;
  /** tablist 的无障碍名称 */
  ariaLabel?: string;
}

export function EditTabs(props: EditTabsProps) {
  const {
    store,
    addable = false,
    onAdd,
    onBeforeChange,
    showSettingTool = false,
    destroyInactivePane = false,
    extra,
    height,
    className,
    style,
    ariaLabel = '标签页',
  } = props;

  const uid = useId();
  const panes = useEditTabsStore(store, (state) => state.panes);
  const activeKey = useEditTabsStore(store, (state) => state.activeKey);
  const visibleTabIds = useEditTabsStore(store, (state) => state.visibleTabIds);

  const visiblePanes = useMemo(
    () => resolveVisiblePanes(panes, visibleTabIds),
    [panes, visibleTabIds],
  );
  const currentKey = useMemo(
    () => resolveActiveKey(visiblePanes, activeKey),
    [visiblePanes, activeKey],
  );

  const tabRefs = useRef(new Map<string, HTMLDivElement>());
  // 关闭标签后把焦点交还给激活标签，保证键盘导航可以继续
  const pendingFocusRef = useRef(false);

  const select = useCallback(
    (key: string) => {
      if (key === currentKey) return;
      onBeforeChange?.(key, currentKey);
      store.getState().setActiveKey(key);
    },
    [currentKey, onBeforeChange, store],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const count = visiblePanes.length;
      if (count === 0) return;
      const index = visiblePanes.findIndex((pane) => pane.key === currentKey);
      const nextIndex = (() => {
        if (event.key === 'ArrowRight') return (index + 1) % count;
        if (event.key === 'ArrowLeft') return (index - 1 + count) % count;
        if (event.key === 'Home') return 0;
        if (event.key === 'End') return count - 1;
        return -1;
      })();
      if (nextIndex < 0) return;

      event.preventDefault();
      const target = visiblePanes[nextIndex];
      if (!target) return;
      select(target.key);
      tabRefs.current.get(target.key)?.focus();
    },
    [currentKey, select, visiblePanes],
  );

  // 激活项变化时滚动到可见区域；关闭标签后把焦点交还给激活标签
  useEffect(() => {
    const shouldFocus = pendingFocusRef.current;
    pendingFocusRef.current = false;
    if (!currentKey) return;
    const element = tabRefs.current.get(currentKey);
    element?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    if (shouldFocus) element?.focus();
  }, [currentKey, panes]);

  const rootStyle: CSSProperties | undefined =
    height === undefined ? style : { ...style, height };

  return (
    <div className={className ? `${styles.root} ${className}` : styles.root} style={rootStyle}>
      <div className={styles.tabBar}>
        <div
          className={styles.tabList}
          role="tablist"
          aria-label={ariaLabel}
          aria-orientation="horizontal"
          onKeyDown={handleKeyDown}
        >
          {visiblePanes.map((pane) => {
            const selected = pane.key === currentKey;
            return (
              <div
                key={pane.key}
                role="tab"
                id={`${uid}-tab-${pane.key}`}
                aria-selected={selected}
                aria-controls={`${uid}-panel-${pane.key}`}
                tabIndex={selected ? 0 : -1}
                className={selected ? `${styles.tab} ${styles.tabActive}` : styles.tab}
                onClick={() => select(pane.key)}
                ref={(element) => {
                  if (element) tabRefs.current.set(pane.key, element);
                  else tabRefs.current.delete(pane.key);
                }}
              >
                <span className={styles.tabTitle}>{pane.title}</span>
                {pane.closable ? (
                  <button
                    type="button"
                    className={styles.closeButton}
                    aria-label={`关闭 ${pane.title}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      pendingFocusRef.current = true;
                      store.getState().removePane(pane.key);
                    }}
                  >
                    <CloseIcon />
                  </button>
                ) : null}
              </div>
            );
          })}
          {addable ? (
            <button
              type="button"
              className={styles.addButton}
              aria-label="新建标签页"
              onClick={() => onAdd?.()}
            >
              <AddIcon />
            </button>
          ) : null}
        </div>
        {showSettingTool || extra ? (
          <div className={styles.extra}>
            {showSettingTool ? <TabSettingTool store={store} /> : null}
            {extra}
          </div>
        ) : null}
      </div>
      <div className={styles.panels}>
        {visiblePanes.map((pane) => {
          const selected = pane.key === currentKey;
          if (!selected && destroyInactivePane) return null;
          return (
            <div
              key={pane.key}
              role="tabpanel"
              id={`${uid}-panel-${pane.key}`}
              aria-labelledby={`${uid}-tab-${pane.key}`}
              hidden={!selected}
              className={styles.panel}
              tabIndex={0}
            >
              {pane.content}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default EditTabs;
