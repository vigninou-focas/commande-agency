import { useEffect, useState } from 'react';
import { useUseCases } from '../container';

const DEFAULT_REFRESH_IN_MS = 60_000;

/**
 * Heure courante rafraîchie périodiquement : un créneau qui vient de commencer
 * cesse d'être proposé sans que l'utilisateur ait à recharger la liste.
 *
 * L'heure vient de l'horloge du conteneur, et non de `new Date()`. Lue
 * directement, elle rendrait les écrans intestables à instant fixé : un
 * scénario écrit autour d'une date finirait par se jouer après elle, et
 * afficherait « Pris » là où il attend « Libre ».
 */
export function useNow(refreshIntervalInMs = DEFAULT_REFRESH_IN_MS): Date {
  const { clock } = useUseCases();
  const [now, setNow] = useState(() => clock.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(clock.now()), refreshIntervalInMs);

    return () => clearInterval(timer);
  }, [clock, refreshIntervalInMs]);

  return now;
}
