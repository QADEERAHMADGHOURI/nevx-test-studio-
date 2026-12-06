function readCsrfCookie(): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(/(?:^|;\s*)nevx_csrf=([^;]+)/);
  if (!match?.[1]) return '';
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

let memoryCsrfToken = '';

export function setMemoryCsrfToken(token: string | null | undefined): void {
  if (token) memoryCsrfToken = token;
}

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;
  captchaRequired?: boolean;
  captcha?: { prompt: string; token: string };
  requiresVerification?: boolean;
  retryAfterSec?: number;

  constructor(
    message: string,
    status: number,
    extra?: {
      fieldErrors?: Record<string, string>;
      captchaRequired?: boolean;
      captcha?: { prompt: string; token: string };
      requiresVerification?: boolean;
      retryAfterSec?: number;
    },
  ) {
    super(message);
    this.status = status;
    this.fieldErrors = extra?.fieldErrors;
    this.captchaRequired = extra?.captchaRequired;
    this.captcha = extra?.captcha;
    this.requiresVerification = extra?.requiresVerification;
    this.retryAfterSec = extra?.retryAfterSec;
  }
}

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const csrf = readCsrfCookie() || memoryCsrfToken;

  const headers: Record<string, string> = {
    'X-Requested-With': 'NevxStoreClient',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(method !== 'GET' && method !== 'HEAD' && csrf ? { 'X-CSRF-Token': csrf } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };

  const response = await fetch(path, {
    ...options,
    credentials: 'include',
    headers,
  });

  let data: any = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (data?.csrfToken) {
    setMemoryCsrfToken(data.csrfToken);
  }

  if (!response.ok) {
    throw new ApiError(data?.error || 'Unable to complete your request. Please try again.', response.status, {
      fieldErrors: data?.fieldErrors,
      captchaRequired: data?.captchaRequired,
      captcha: data?.captcha,
      requiresVerification: data?.requiresVerification,
      retryAfterSec: data?.retryAfterSec,
    });
  }

  return data as T;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}
