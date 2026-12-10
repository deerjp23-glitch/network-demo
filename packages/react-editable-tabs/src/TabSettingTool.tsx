import { useEffect, useMemo, useRef, useState } from 'react';
import { GearIcon } from './icons';
import { useEditTabsStore, type EditTabsStore } from './store';
import styles from './TabSettingTool.module.css';

export interface TabSettingToolProps {
  store: EditTabsStore;
}

/** 标签显示设置：控制哪些标签可见，并持久化到注入的 storage */
export function TabSettingTool({ store }: TabSettingToolProps) {
  const tabs = useEditTabsStore(store, (state) => state.tabs);
  const visibleTabIds = useEditTabsStore(store, (state) => state.visibleTabIds);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const allRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const entries = useMemo(() => Object.entries(tabs), [tabs]);
  const existingIds = useMemo(() => entries.map(([id]) => id), [entries]);

  const selectedIds = useMemo(() => {
    const base = visibleTabIds ?? entries.filter(([, tab]) => tab.defShow).map(([id]) => id);
    return base.filter((id) => existingIds.includes(id));
  }, [entries, existingIds, visibleTabIds]);

  const toggleable = useMemo(() => entries.filter(([, tab]) => !tab.disabled), [entries]);
  const allSelected = toggleable.every(([id]) => selectedIds.includes(id));
  const noneSelected = toggleable.every(([id]) => !selectedIds.includes(id));
  const indeterminate = !allSelected && !noneSelected;

  useEffect(() => {
    if (allRef.current) allRef.current.indeterminate = indeterminate;
  }, [indeterminate, open]);

  const update = (ids: string[]) => store.getState().setVisibleTabIds(ids);

  const handleToggle = (id: string) => {
    update(
      selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id],
    );
  };

  const handleToggleAll = () => {
    if (allSelected) update(entries.filter(([, tab]) => tab.disabled).map(([id]) => id));
    else update(existingIds);
  };

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={styles.trigger}
        aria-label="标签显示设置"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <GearIcon />
      </button>
      {open ? (
        <div className={styles.panel} role="dialog" aria-label="标签显示设置">
          <label className={styles.item}>
            <input
              ref={allRef}
              type="checkbox"
              checked={allSelected}
              onChange={handleToggleAll}
            />
            <span>{allSelected ? '全部取消' : '全部选中'}</span>
          </label>
          <div className={styles.divider} />
          {entries.map(([id, tab]) => (
            <label key={id} className={styles.item}>
              <input
                type="checkbox"
                checked={tab.disabled === true || selectedIds.includes(id)}
                disabled={tab.disabled === true}
                onChange={() => handleToggle(id)}
              />
              <span>{tab.title}</span>
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}
