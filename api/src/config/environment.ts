const REQUIRED_VARIABLES = ['DATABASE_URL'] as const;

const DEFAULT_PORT = 3000;
const MAX_PORT = 65_535;

/** Sans proxy devant l'API, l'adresse de transport est déjà celle du client. */
const DEFAULT_TRUSTED_PROXY_HOPS = 0;

/**
 * Validée au démarrage : mieux vaut un échec immédiat qu'une API qui répond
 * en 500 sur chaque requête parce qu'une variable manque.
 */
export function validateEnvironment(
  raw: Record<string, unknown>,
): Record<string, unknown> {
  const missing = REQUIRED_VARIABLES.filter((name) => {
    const value = raw[name];
    return typeof value !== 'string' || value.trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(`Variable(s) d'environnement manquante(s) : ${missing.join(', ')}`);
  }

  const rawPort = raw['PORT'] ?? DEFAULT_PORT;
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > MAX_PORT) {
    throw new Error(`PORT invalide : ${JSON.stringify(rawPort)}`);
  }

  const rawHops = raw['TRUSTED_PROXY_HOPS'] ?? DEFAULT_TRUSTED_PROXY_HOPS;
  const trustedProxyHops = Number(rawHops);
  if (!Number.isInteger(trustedProxyHops) || trustedProxyHops < 0) {
    throw new Error(`TRUSTED_PROXY_HOPS invalide : ${JSON.stringify(rawHops)}`);
  }

  return { ...raw, PORT: port, TRUSTED_PROXY_HOPS: trustedProxyHops };
}

/**
 * Refuse tout par défaut : ouvrir l'API à n'importe quelle origine doit être un
 * geste explicite, pas la conséquence d'une variable oubliée.
 */
export function parseCorsOrigins(raw: string | undefined): string[] | boolean {
  const value = raw?.trim() ?? '';

  if (value === '') {
    return false;
  }
  if (value === '*') {
    return true;
  }

  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '');
}
