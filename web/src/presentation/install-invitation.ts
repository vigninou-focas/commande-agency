const STORAGE_KEY = 'salon.installInvitationDismissed';

/**
 * Mémorise le refus de la proposition d'installation. Comme pour l'adresse
 * e-mail, l'indisponibilité du stockage local est sans conséquence : au pire,
 * la proposition reparaît à la visite suivante.
 */
export function wasInvitationDismissed(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'oui';
  } catch {
    return false;
  }
}

export function rememberInvitationDismissed(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, 'oui');
  } catch {
    return;
  }
}
