const DEFAULT_API_URL = 'http://localhost:3000';

/**
 * Seule origine de configuration côté navigateur. Tout ce qui est préfixé
 * VITE_ finit dans le bundle : aucun secret n'a sa place ici.
 */
export function apiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL;

  if (typeof configured !== 'string' || configured.trim() === '') {
    return DEFAULT_API_URL;
  }

  return configured.trim().replace(/\/+$/, '');
}
