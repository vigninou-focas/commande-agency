import { useCallback, useEffect, useState } from 'react';
import { isRunningInstalled } from '../../infrastructure/device/platform';

/**
 * L'événement que Chrome émet lorsqu'il juge le site installable. Il n'est
 * pas encore dans la définition standard du DOM, d'où cette déclaration.
 */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface InstallOffer {
  /** Le navigateur accepte de déclencher l'installation lui-même. */
  readonly available: boolean;
  /** La page tourne déjà en application installée. */
  readonly installed: boolean;
  install: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

/**
 * Capte la proposition d'installation du navigateur pour la rejouer au moment
 * choisi par l'utilisateur.
 *
 * Chrome n'émet l'événement qu'une fois, au chargement, et l'annule si on ne
 * le retient pas. Safari ne l'émet jamais : sur iOS, l'installation passe par
 * le menu de partage, et la page l'explique au lieu de proposer un bouton
 * qui ne ferait rien.
 */
export function useInstallPrompt(): InstallOffer {
  const [pending, setPending] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => isRunningInstalled());

  useEffect(() => {
    function retain(event: Event): void {
      event.preventDefault();
      setPending(event as InstallPromptEvent);
    }

    function acknowledge(): void {
      setInstalled(true);
      setPending(null);
    }

    window.addEventListener('beforeinstallprompt', retain);
    window.addEventListener('appinstalled', acknowledge);

    return () => {
      window.removeEventListener('beforeinstallprompt', retain);
      window.removeEventListener('appinstalled', acknowledge);
    };
  }, []);

  const install = useCallback(async () => {
    if (pending === null) {
      return 'unavailable' as const;
    }

    await pending.prompt();
    const { outcome } = await pending.userChoice;

    // La proposition n'est utilisable qu'une fois.
    setPending(null);

    return outcome;
  }, [pending]);

  return { available: pending !== null, installed, install };
}
