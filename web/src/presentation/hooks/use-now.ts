import { useEffect, useState } from 'react';
import { useUseCases } from '../container';

const DEFAULT_REFRESH_IN_MS = 60_000;

/**
 * Heure courante rafraîchie périodiquement : un créneau qui vient de commencer
 * cesse d'être proposé sans que l'utilisateur ait à recharger la page.
 *
 * L'heure vient du conteneur, et non de `new Date()`. Lue directement, elle
 * rendrait les pages intestables à instant fixé : un scénario écrit autour
 * d'une date finirait par se jouer après elle, et le même test passerait un
 * jour puis échouerait le lendemain.
 */
export function useNow(refreshIntervalInMs = DEFAULT_REFRESH_IN_MS): Date {
  const { now: readNow } = useUseCases();
  const [now, setNow] = useState(() => readNow());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(readNow()), refreshIntervalInMs);

    return () => window.clearInterval(timer);
  }, [readNow, refreshIntervalInMs]);

  return now;
}
