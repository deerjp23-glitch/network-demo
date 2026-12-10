import './style.css';

export { EditTabs, default } from './EditTabs';
export type { EditTabsProps } from './EditTabs';
export { TabSettingTool } from './TabSettingTool';
export type { TabSettingToolProps } from './TabSettingTool';
export { createEditTabsStore, useEditTabsStore } from './store';
export type {
  AddPaneOptions,
  CreateEditTabsStoreOptions,
  EditTabsActions,
  EditTabsStore,
  EditTabsStoreState,
  NewPaneInput,
} from './store';
export type { EditTabsState, KeyValueStorage, Pane, ShareInfo, TabDefinition } from './types';
export {
  buildInitialPanes,
  createMemoryStorage,
  createPaneKey,
  parseVisibleTabIds,
  resolveActiveKey,
  resolveNextActiveKey,
  resolveVisiblePanes,
  serializeVisibleTabIds,
} from './pure';
