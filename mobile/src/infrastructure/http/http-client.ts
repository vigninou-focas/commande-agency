import { CodedError } from '../../domain/errors';
import { ApiErrorDto } from './dto';

const DEFAULT_TIMEOUT_IN_MS = 8_000;

export const NETWORK_ERROR_CODE = 'NETWORK_UNAVAILABLE';
export const UNEXPECTED_ERROR_CODE = 'UNEXPECTED_ERROR';

export class HttpError extends Error implements CodedError {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number | null,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export type QueryParams = Record<string, string | undefined>;

export class HttpClient {
  constructor(
    private readonly baseUrl: string,
    private readonly timeoutInMs: number = DEFAULT_TIMEOUT_IN_MS,
  ) {}

  get<T>(path: string, params: QueryParams = {}): Promise<T> {
    return this.send<T>(path, { method: 'GET' }, params);
  }

  post<T>(path: string, body: unknown): Promise<T> {
    return this.send<T>(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  private async send<T>(
    path: string,
    init: RequestInit,
    params: QueryParams = {},
  ): Promise<T> {
    const controller = new AbortController();
    const expiration = setTimeout(() => controller.abort(), this.timeoutInMs);

    let response: Response;
    try {
      response = await fetch(this.buildUrl(path, params), {
        ...init,
        signal: controller.signal,
        headers: { Accept: 'application/json', ...init.headers },
        // Les réponses portent des données personnelles : rien ne doit être
        // conservé par le cache du système, ni suivi vers un autre hôte.
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
      });
    } catch {
      // Expiration du délai et coupure réseau se rejoignent ici : dans les deux cas le serveur est injoignable.
      throw new HttpError(
        NETWORK_ERROR_CODE,
        'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.',
        null,
      );
    } finally {
      clearTimeout(expiration);
    }

    if (!response.ok) {
      throw await this.toError(response);
    }

    return (await response.json()) as T;
  }

  private buildUrl(path: string, params: QueryParams): string {
    const query = Object.entries(params)
      .filter((entry): entry is [string, string] => entry[1] !== undefined)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&');

    return `${this.baseUrl}${path}${query === '' ? '' : `?${query}`}`;
  }

  private async toError(response: Response): Promise<HttpError> {
    let body: Partial<ApiErrorDto> | null = null;
    try {
      body = (await response.json()) as Partial<ApiErrorDto>;
    } catch {
      body = null;
    }

    const message = Array.isArray(body?.message) ? body.message.join('\n') : body?.message;

    return new HttpError(
      body?.code ?? UNEXPECTED_ERROR_CODE,
      message ?? "Une erreur inattendue est survenue. Merci de réessayer dans un instant.",
      response.status,
    );
  }
}
