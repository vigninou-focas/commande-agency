import { useCallback, useEffect, useMemo, useState } from 'react';
import { errorMessage } from '../error-message';

export interface AsyncState<T> {
  data: T | undefined;
  isLoading: boolean;
  error: string | undefined;
  reload: () => void;
}

interface Request<T> {
  attempt: number;
  load: () => Promise<T>;
}

interface Settled<T> {
  request: Request<T> | null;
  data?: T;
  error?: string;
}

/**
 * Enveloppe un chargement asynchrone. `load` doit être mémoïsé par l'appelant :
 * son identité déclenche le rechargement. Passer `null` met le hook en veille.
 *
 * L'état de chargement est déduit de la requête en cours plutôt que stocké, et
 * le résultat d'un appel devenu obsolète est ignoré.
 */
export function useAsync<T>(load: (() => Promise<T>) | null): AsyncState<T> {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled<T>>({ request: null });

  const request = useMemo<Request<T> | null>(
    () => (load === null ? null : { attempt, load }),
    [load, attempt],
  );

  useEffect(() => {
    if (request === null) {
      return;
    }

    let current = true;
    void request.load().then(
      (data) => {
        if (current) {
          setSettled({ request, data });
        }
      },
      (cause: unknown) => {
        if (current) {
          setSettled({ request, error: errorMessage(cause) });
        }
      },
    );

    return () => {
      current = false;
    };
  }, [request]);

  const isSettled = settled.request === request;

  return {
    data: isSettled ? settled.data : undefined,
    isLoading: request !== null && !isSettled,
    error: isSettled ? settled.error : undefined,
    reload: useCallback(() => setAttempt((previous) => previous + 1), []),
  };
}
