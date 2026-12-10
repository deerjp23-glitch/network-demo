import { createEditTabsStore } from 'react-editable-tabs';
import { createLocalStorage } from '@network-demo/shared';
import { tabDefs } from './menus';

/** shell 持有 tab store（R30）；visibleTabIds 由 EditTabs 自己持久化 */
export const tabStore = createEditTabsStore({
  tabs: tabDefs,
  storage: createLocalStorage('shell'),
  storageKey: 'visible-tabs',
});
