/**
 * AG Grid v33+ 必须显式注册模块。
 * 这是一个有副作用的模块：被打包进 dist/index.js，package.json 的 sideEffects 已声明。
 */
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';

ModuleRegistry.registerModules([AllCommunityModule]);
