/** 骨架阶段用固定权限集合；接入真实鉴权后替换这里 */
const granted = new Set<string>(['monitor:view', 'config:view']);

export function canAccess(permission?: string): boolean {
  return !permission || granted.has(permission);
}
