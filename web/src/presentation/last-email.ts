const STORAGE_KEY = 'salon.lastEmail';

/**
 * Évite de retaper son adresse à chaque visite. Le stockage local peut être
 * indisponible (navigation privée, politique du navigateur) : l'échec est sans
 * conséquence pour l'utilisateur.
 */
export function readLastEmail(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function rememberLastEmail(email: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, email.trim().toLowerCase());
  } catch {
    return;
  }
}
