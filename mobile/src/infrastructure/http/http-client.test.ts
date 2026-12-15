import { HttpClient, HttpError, NETWORK_ERROR_CODE, UNEXPECTED_ERROR_CODE } from './http-client';

const BASE_URL = 'http://localhost:3000';

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe('HttpClient', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    (globalThis as { fetch: unknown }).fetch = fetchMock;
  });

  it('sérialise les paramètres de requête fournis', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, []));

    await new HttpClient(BASE_URL).get('/slots', {
      from: '2026-12-16T08:00:00.000Z',
      onlyAvailable: 'true',
      to: undefined,
    });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `${BASE_URL}/slots?from=2026-12-16T08%3A00%3A00.000Z&onlyAvailable=true`,
    );
  });

  it('traduit une erreur applicative en conservant son code et son message', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(409, {
        statusCode: 409,
        code: 'SLOT_ALREADY_BOOKED',
        message: "Ce créneau vient d'être réservé. Merci d'en choisir un autre.",
      }),
    );

    await expect(new HttpClient(BASE_URL).post('/bookings', {})).rejects.toMatchObject({
      code: 'SLOT_ALREADY_BOOKED',
      message: "Ce créneau vient d'être réservé. Merci d'en choisir un autre.",
      status: 409,
    });
  });

  it('regroupe les messages de validation renvoyés sous forme de tableau', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, {
        statusCode: 400,
        code: 'VALIDATION_FAILED',
        message: ['slotId doit être un UUID', 'customerEmail est requis'],
      }),
    );

    await expect(new HttpClient(BASE_URL).post('/bookings', {})).rejects.toThrow(
      'slotId doit être un UUID\ncustomerEmail est requis',
    );
  });

  it('retombe sur un code générique quand la réponse d\'erreur est illisible', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => {
        throw new Error('pas du JSON');
      },
    } as unknown as Response);

    await expect(new HttpClient(BASE_URL).get('/slots')).rejects.toMatchObject({
      code: UNEXPECTED_ERROR_CODE,
    });
  });

  it('distingue la panne réseau de l\'erreur applicative', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    const failure: unknown = await new HttpClient(BASE_URL).get('/slots').catch((error) => error);

    expect(failure).toBeInstanceOf(HttpError);
    expect((failure as HttpError).code).toBe(NETWORK_ERROR_CODE);
    expect((failure as HttpError).status).toBeNull();
  });

  it('abandonne la requête au-delà du délai imparti', async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );

    const pending = new HttpClient(BASE_URL, 50).get('/slots').catch((error: unknown) => error);
    jest.advanceTimersByTime(50);

    expect((await pending as HttpError).code).toBe(NETWORK_ERROR_CODE);
    jest.useRealTimers();
  });
});
