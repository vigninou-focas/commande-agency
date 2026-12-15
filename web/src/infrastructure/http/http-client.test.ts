import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError } from './errors';
import { HttpClient } from './http-client';

function respond(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('HttpClient', () => {
  const client = new HttpClient('http://api.test');

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('ajoute les paramètres de requête définis et ignore les autres', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respond(200, []));
    vi.stubGlobal('fetch', fetchMock);

    await client.get('/slots', { from: '2026-12-16T08:00:00.000Z', to: undefined });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'http://api.test/slots?from=2026-12-16T08%3A00%3A00.000Z',
    );
  });

  it('n\'échange aucun cookie avec l\'API', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respond(200, []));
    vi.stubGlobal('fetch', fetchMock);

    await client.get('/slots');

    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ credentials: 'omit' });
  });

  it('transforme une erreur de l\'API en ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        respond(409, {
          statusCode: 409,
          code: 'SLOT_ALREADY_BOOKED',
          message: "Ce créneau vient d'être réservé.",
        }),
      ),
    );

    const failure = await client.post('/bookings', {}).catch((cause: unknown) => cause);

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({
      code: 'SLOT_ALREADY_BOOKED',
      statusCode: 409,
      isSlotTaken: true,
    });
  });

  it('agrège les messages de validation renvoyés en tableau', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        respond(400, {
          statusCode: 400,
          code: 'VALIDATION_FAILED',
          message: ['email should not be empty', 'email must be a string'],
        }),
      ),
    );

    const failure = (await client
      .get('/bookings')
      .catch((cause: unknown) => cause)) as ApiError;

    expect(failure.message).toBe('email should not be empty email must be a string');
  });

  it('reste explicite quand le corps d\'erreur est illisible', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('<html>502</html>', { status: 502 })),
    );

    const failure = (await client
      .get('/slots')
      .catch((cause: unknown) => cause)) as ApiError;

    expect(failure.code).toBe('REQUEST_FAILED');
    expect(failure.statusCode).toBe(502);
  });

  it('signale une panne réseau', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(client.get('/slots')).rejects.toBeInstanceOf(NetworkError);
  });
});
