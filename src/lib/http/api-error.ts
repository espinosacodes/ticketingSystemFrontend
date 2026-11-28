import { isAxiosError } from 'axios';
import type { ApiErrorResponse } from '@/interfaces';

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly error: string;
  public readonly messages: string[];
  public readonly path?: string;
  public readonly timestamp?: string;

  constructor(params: {
    statusCode: number;
    error: string;
    message: string;
    messages?: string[];
    path?: string;
    timestamp?: string;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.statusCode = params.statusCode;
    this.error = params.error;
    this.messages = params.messages ?? [params.message];
    this.path = params.path;
    this.timestamp = params.timestamp;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function parseApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (isAxiosError(error)) {
    if (error.response) {
      const data = error.response.data as Partial<ApiErrorResponse> | undefined;
      const statusCode = data?.statusCode ?? error.response.status;
      const rawMessage = data?.message;

      const messages = Array.isArray(rawMessage)
        ? rawMessage
        : rawMessage
          ? [rawMessage]
          : [fallbackMessageForStatus(statusCode)];

      return new ApiError({
        statusCode,
        error: data?.error ?? error.response.statusText ?? 'Error',
        message: messages.join('. '),
        messages,
        path: data?.path,
        timestamp: data?.timestamp,
      });
    }

    if (error.code === 'ECONNABORTED') {
      return new ApiError({
        statusCode: 408,
        error: 'Request Timeout',
        message:
          'El servidor tardó demasiado en responder. Si la API estaba en reposo, intenta nuevamente en unos segundos.',
      });
    }

    return new ApiError({
      statusCode: 0,
      error: 'Network Error',
      message: 'No se pudo conectar con el servidor. Verifica tu conexión o el estado de la API.',
    });
  }

  if (error instanceof Error) {
    return new ApiError({
      statusCode: 500,
      error: 'Unexpected Error',
      message: error.message || 'Ocurrió un error inesperado.',
    });
  }

  return new ApiError({
    statusCode: 500,
    error: 'Unexpected Error',
    message: 'Ocurrió un error inesperado.',
  });
}

function fallbackMessageForStatus(status: number): string {
  switch (status) {
    case 400:
      return 'Los datos enviados no son válidos.';
    case 401:
      return 'Tu sesión no es válida o ha expirado. Inicia sesión nuevamente.';
    case 403:
      return 'No tienes permisos suficientes para realizar esta acción.';
    case 404:
      return 'El recurso solicitado no fue encontrado.';
    case 409:
      return 'Conflicto con el estado actual del recurso.';
    default:
      return 'Error interno del servidor. Intenta más tarde.';
  }
}
