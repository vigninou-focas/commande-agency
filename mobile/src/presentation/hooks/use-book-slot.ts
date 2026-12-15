import { useCallback, useState } from 'react';
import type { BookSlotCommand } from '../../application/use-cases/book-slot.use-case';
import { Booking } from '../../domain/entities/booking';
import { useUseCases } from '../container';
import { errorCodeOf, toDisplayMessage } from '../error-message';

export interface BookSlotForm {
  isSubmitting: boolean;
  error: string | null;
  errorCode: string | null;
  submit: (command: BookSlotCommand) => Promise<Booking | null>;
  clearError: () => void;
}

export function useBookSlot(): BookSlotForm {
  const { bookSlot } = useUseCases();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const submit = useCallback(
    async (command: BookSlotCommand): Promise<Booking | null> => {
      setIsSubmitting(true);
      setError(null);
      setErrorCode(null);

      try {
        return await bookSlot.execute(command);
      } catch (caught) {
        setError(toDisplayMessage(caught));
        setErrorCode(errorCodeOf(caught));
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    [bookSlot],
  );

  const clearError = useCallback(() => {
    setError(null);
    setErrorCode(null);
  }, []);

  return { isSubmitting, error, errorCode, submit, clearError };
}
