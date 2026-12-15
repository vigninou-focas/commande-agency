import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'bookings.customer-email';

export interface RememberedEmail {
  email: string;
  setEmail: (value: string) => void;
  isRestored: boolean;
  remember: (value: string) => void;
}

export function useRememberedEmail(): RememberedEmail {
  const [email, setEmail] = useState('');
  const [isRestored, setIsRestored] = useState(false);

  useEffect(() => {
    let cancelled = false;

    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!cancelled && stored !== null) {
          setEmail(stored);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) {
          setIsRestored(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Un stockage indisponible ne doit pas empêcher la consultation des réservations.
  const remember = useCallback((value: string) => {
    void AsyncStorage.setItem(STORAGE_KEY, value).catch(() => undefined);
  }, []);

  return { email, setEmail, isRestored, remember };
}
