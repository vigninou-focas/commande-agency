import { useCallback, useState } from 'react';
import { Booking } from '../../domain/entities/booking';
import { useUseCases } from '../container';
import { toDisplayMessage } from '../error-message';

export interface CustomerBookings {
  /** null tant qu'aucune recherche n'a abouti : l'écran distingue ainsi « vide » de « pas encore demandé ». */
  bookings: Booking[] | null;
  isLoading: boolean;
  error: string | null;
  /** Renvoie vrai lorsque la recherche a abouti, ce qui autorise la mémorisation de l'e-mail. */
  search: (email: string) => Promise<boolean>;
}

export function useCustomerBookings(): CustomerBookings {
  const { listCustomerBookings } = useUseCases();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(
    async (email: string): Promise<boolean> => {
      setIsLoading(true);
      setError(null);

      try {
        setBookings(await listCustomerBookings.execute({ email }));
        return true;
      } catch (caught) {
        setBookings(null);
        setError(toDisplayMessage(caught));
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [listCustomerBookings],
  );

  return { bookings, isLoading, error, search };
}
