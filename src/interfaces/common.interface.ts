export const VALID_ROLES = {
  ADMIN: 'admin',
  COUNTER: 'counter',
  CUSTOMER: 'customer',
} as const;

export type ValidRole = (typeof VALID_ROLES)[keyof typeof VALID_ROLES];

export interface PaginationParams {
  limit?: number;
  offset?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface ApiErrorResponse {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}
