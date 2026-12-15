import { ApiError, NetworkError } from './errors';

const DEFAULT_TIMEOUT_IN_MS = 8_000;

interface ErrorPayload {
  code?: unknown;
  message?: unknown;
}

export class HttpClient {
  constructor(
    private readonly baseUrl: string,
    private readonly timeoutInMs: number = DEFAULT_TIMEOUT_IN_MS,
  ) {}

  get<T>(path: string, query: Record<string, string | undefined> = {}): Promise<T> {
    return this.send<T>(this.buildUrl(path, query), { method: 'GET' });
  }

  post<T>(path: string, body: unknown): Promise<T> {
    return this.send<T>(this.buildUrl(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  private async send<T>(url: string, init: RequestInit): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutInMs);

    let response: Response;
    try {
      response = await fetch(url, {
        ...init,
        signal: controller.signal,
        // Aucun cookie n'est échangé avec l'API : rien à exposer en CSRF.
        credentials: 'omit',
        mode: 'cors',
        cache: 'no-store',
        redirect: 'error',
      });
    } catch {
      throw new NetworkError();
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      throw await toApiError(response);
    }

    return (await response.json()) as T;
  }

  private buildUrl(path: string, query: Record<string, string | undefined> = {}): string {
    const url = new URL(`${this.baseUrl}${path}`);

    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        url.searchParams.set(key, value);
      }
    }

    return url.toString();
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  let payload: ErrorPayload = {};
  try {
    payload = (await response.json()) as ErrorPayload;
  } catch {
    payload = {};
  }

  return new ApiError(
    typeof payload.code === 'string' ? payload.code : 'REQUEST_FAILED',
    readMessage(payload.message) ?? "La demande n'a pas pu être traitée.",
    response.status,
  );
}

function readMessage(message: unknown): string | undefined {
  if (typeof message === 'string') {
    return message;
  }
  if (Array.isArray(message)) {
    return message.filter((line) => typeof line === 'string').join(' ');
  }

  return undefined;
}
