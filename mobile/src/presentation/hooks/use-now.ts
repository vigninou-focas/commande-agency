import { useEffect, useState } from 'react';

const DEFAULT_REFRESH_IN_MS = 60_000;

/**
 * Heure courante rafraîchie périodiquement : un créneau qui vient de commencer
 * cesse d'être proposé sans que l'utilisateur ait à recharger la liste.
 */
export function useNow(refreshIntervalInMs = DEFAULT_REFRESH_IN_MS): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), refreshIntervalInMs);

    return () => clearInterval(timer);
  }, [refreshIntervalInMs]);

  return now;
}
