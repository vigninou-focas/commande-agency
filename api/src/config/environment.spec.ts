import { describe, expect, it } from 'vitest';
import { parseCorsOrigins, validateEnvironment } from './environment.js';

describe('validateEnvironment', () => {
  const valid = { DATABASE_URL: 'postgresql://salon:salon@localhost:5432/salon' };

  it('applique le port par défaut', () => {
    expect(validateEnvironment(valid)['PORT']).toBe(3000);
  });

  it('convertit le port en nombre', () => {
    expect(validateEnvironment({ ...valid, PORT: '8080' })['PORT']).toBe(8080);
  });

  it.each([{}, { DATABASE_URL: '   ' }, { DATABASE_URL: 42 }])(
    'refuse de démarrer sans URL de base de données',
    (raw) => {
      expect(() => validateEnvironment(raw)).toThrow(/DATABASE_URL/);
    },
  );

  it.each(['0', '70000', 'abc', '3000.5'])('refuse le port %s', (port) => {
    expect(() => validateEnvironment({ ...valid, PORT: port })).toThrow(/PORT/);
  });

  it('ne fait confiance à aucun proxy par défaut', () => {
    expect(validateEnvironment(valid)['TRUSTED_PROXY_HOPS']).toBe(0);
  });

  it('convertit le nombre de relais en nombre', () => {
    expect(
      validateEnvironment({ ...valid, TRUSTED_PROXY_HOPS: '2' })['TRUSTED_PROXY_HOPS'],
    ).toBe(2);
  });

  it.each(['-1', 'true', '1.5'])('refuse %s relais de confiance', (hops) => {
    expect(() => validateEnvironment({ ...valid, TRUSTED_PROXY_HOPS: hops })).toThrow(
      /TRUSTED_PROXY_HOPS/,
    );
  });
});

describe('parseCorsOrigins', () => {
  it('n\'autorise aucune origine quand la variable est absente ou vide', () => {
    expect(parseCorsOrigins(undefined)).toBe(false);
    expect(parseCorsOrigins('  ')).toBe(false);
  });

  it('n\'ouvre à toutes les origines que sur demande explicite', () => {
    expect(parseCorsOrigins('*')).toBe(true);
  });

  it('accepte une liste d\'origines', () => {
    expect(parseCorsOrigins('http://localhost:5173, https://salon.example')).toEqual([
      'http://localhost:5173',
      'https://salon.example',
    ]);
  });
});
