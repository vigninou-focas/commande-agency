import { useEffect, useState } from 'react';

const DEFAULT_REFRESH_IN_MS = 60_000;

/**
 * Heure courante rafraîchie périodiquement : un créneau qui vient de commencer
 * cesse d'être proposé sans que l'utilisateur ait à recharger la page.
 */
export function useNow(refreshIntervalInMs = DEFAULT_REFRESH_IN_MS): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), refreshIntervalInMs);

    return () => window.clearInterval(timer);
  }, [refreshIntervalInMs]);

  return now;
}
