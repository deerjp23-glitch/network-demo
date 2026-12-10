export type Nullable<T> = T | null;

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

/** 后端统一响应信封 */
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

/** 统一分页结构 */
export interface PageResult<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** 统一错误类型 */
export interface AppError {
  code: number;
  message: string;
  cause?: unknown;
}
