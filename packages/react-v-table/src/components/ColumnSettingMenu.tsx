import { useEffect, useMemo, useRef, useState } from 'react';
import { cx } from '../pure';
import type { ColumnSettingOption } from '../types';
import styles from './ColumnSettingMenu.module.css';

export interface ColumnSettingMenuProps {
  options: ColumnSettingOption[];
  /** 当前显示的列 */
  value: string[];
  onChange: (fields: string[]) => void;
  /** 重置时的目标列；不传表示全部列 */
  resetValues?: string[];
  /** 自定义重置行为；提供时优先于 resetValues */
  onReset?: () => void;
}

/** 列显示设置菜单：固定列不可取消、全选/半选、搜索、确认/重置 */
export default function ColumnSettingMenu({
  options,
  value,
  onChange,
  resetValues,
  onReset,
}: ColumnSettingMenuProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>(value);
  const [searchKey, setSearchKey] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const { fixed, selectable } = useMemo(() => {
    const fixedOptions: ColumnSettingOption[] = [];
    const selectableOptions: ColumnSettingOption[] = [];
    options.forEach((option) => {
      (option.disabled ? fixedOptions : selectableOptions).push(option);
    });
    return { fixed: fixedOptions, selectable: selectableOptions };
  }, [options]);

  const fixedValues = useMemo(() => fixed.map((option) => option.value), [fixed]);

  const visibleOptions = useMemo(() => {
    const key = searchKey.trim().toLowerCase();
    if (!key) return selectable;
    const matched: ColumnSettingOption[] = [];
    const rest: ColumnSettingOption[] = [];
    selectable.forEach((option) => {
      const hit =
        option.label.toLowerCase().includes(key) || option.value.toLowerCase().includes(key);
      (hit ? matched : rest).push(option);
    });
    return [...matched, ...rest];
  }, [selectable, searchKey]);

  const matchedSet = useMemo(() => {
    const key = searchKey.trim().toLowerCase();
    if (!key) return null;
    return new Set(
      selectable
        .filter(
          (option) =>
            option.label.toLowerCase().includes(key) || option.value.toLowerCase().includes(key),
        )
        .map((option) => option.value),
    );
  }, [selectable, searchKey]);

  const allChecked = draft.length === options.length;
  const indeterminate = draft.length > 0 && draft.length < options.length;

  const toggle = (field: string) => {
    setDraft((prev) =>
      prev.includes(field) ? prev.filter((item) => item !== field) : [...prev, field],
    );
  };

  const handleAll = () => {
    setDraft(allChecked ? fixedValues : options.map((option) => option.value));
  };

  const confirm = (next?: string[]) => {
    const merged = [...new Set([...(next ?? draft), ...fixedValues])];
    onChange(merged);
    setOpen(false);
  };

  const handleReset = () => {
    if (onReset) {
      onReset();
      setOpen(false);
      return;
    }
    const target = resetValues ?? options.map((option) => option.value);
    setDraft(target);
    confirm(target);
  };

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={styles.trigger}
        aria-label="列显示设置"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        ⚙
      </button>
      {open ? (
        <div className={styles.panel} role="dialog" aria-label="列显示设置">
          {fixed.length > 0 ? (
            <div className={styles.group}>
              {fixed.map((option) => (
                <label key={option.value} className={cx(styles.item, styles.disabled)}>
                  <input type="checkbox" checked disabled readOnly />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          ) : null}

          <label className={styles.item}>
            <input
              type="checkbox"
              checked={allChecked}
              ref={(el) => {
                if (el) el.indeterminate = indeterminate;
              }}
              onChange={handleAll}
            />
            <span>全选</span>
          </label>

          <input
            className={styles.search}
            type="search"
            placeholder="搜索字段"
            value={searchKey}
            onChange={(event) => setSearchKey(event.target.value)}
          />

          <div className={styles.list}>
            {visibleOptions.map((option) => (
              <label
                key={option.value}
                className={styles.item}
                hidden={matchedSet ? !matchedSet.has(option.value) : false}
              >
                <input
                  type="checkbox"
                  checked={draft.includes(option.value)}
                  onChange={() => toggle(option.value)}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>

          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={() => confirm()}>
              确认
            </button>
            <button type="button" onClick={handleReset}>
              重置
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
