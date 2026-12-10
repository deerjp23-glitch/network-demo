/** 主题 token：只放与业务无关的基础设施级设计变量 */
export const tokens = {
  color: {
    bg: '#f5f7fa',
    surface: '#ffffff',
    border: '#e3e6ec',
    text: '#1f2329',
    textMuted: '#8a919e',
    brand: '#2f6bff',
    danger: '#e5484d',
  },
  radius: { sm: 4, md: 8 },
  spacing: { sm: 8, md: 12, lg: 16 },
} as const;

export type ThemeTokens = typeof tokens;
