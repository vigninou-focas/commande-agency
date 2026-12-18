import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { Slot } from '../../domain/entities/slot';
import { CustomerName } from '../../domain/value-objects/customer-name';
import { EmailAddress } from '../../domain/value-objects/email-address';
import { formatDay, formatPeriod } from '../formatting';
import { useBookingQuota } from '../hooks/use-booking-quota';
import { StatusMessage } from './status-message';

export interface BookingFormValues {
  customerName: string;
  customerEmail: string;
}

interface BookingDialogProps {
  slot: Slot;
  defaultEmail: string;
  isSubmitting: boolean;
  error: string | undefined;
  onSubmit: (values: BookingFormValues) => void;
  onClose: () => void;
}

export function BookingDialog({
  slot,
  defaultEmail,
  isSubmitting,
  error,
  onSubmit,
  onClose,
}: BookingDialogProps) {
  const titleId = useId();
  const nameId = useId();
  const emailId = useId();
  const nameInput = useRef<HTMLInputElement>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState(defaultEmail);

  useEffect(() => {
    nameInput.current?.focus();
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const quota = useBookingQuota(customerEmail);
  const isQuotaReached = quota?.isReached === true;

  const isComplete =
    CustomerName.isValid(customerName) &&
    EmailAddress.isValid(customerEmail) &&
    !isQuotaReached;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({ customerName, customerEmail });
  };

  return (
    <div className="overlay">
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId}>Réserver ce créneau</h2>
        <p className="dialog-slot">
          {formatDay(slot.period.startsAt)} · {formatPeriod(slot.period)}
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor={nameId}>Nom</label>
          <input
            id={nameId}
            ref={nameInput}
            name="customerName"
            autoComplete="name"
            value={customerName}
            onChange={(event) => setCustomerName(event.target.value)}
            disabled={isSubmitting}
            required
          />

          <label htmlFor={emailId}>Adresse e-mail</label>
          <input
            id={emailId}
            name="customerEmail"
            type="email"
            autoComplete="email"
            value={customerEmail}
            onChange={(event) => setCustomerEmail(event.target.value)}
            disabled={isSubmitting}
            required
          />

          {isQuotaReached && (
            <StatusMessage tone="error">
              Cette adresse détient déjà {quota.maximum} rendez-vous à venir, soit le
              maximum. Honorez-en un, ou annulez-le, avant d’en réserver un nouveau.
            </StatusMessage>
          )}

          {error !== undefined && <StatusMessage tone="error">{error}</StatusMessage>}

          <div className="dialog-actions">
            <button type="button" onClick={onClose} disabled={isSubmitting}>
              Annuler
            </button>
            <button type="submit" disabled={!isComplete || isSubmitting}>
              {isSubmitting ? 'Envoi...' : 'Confirmer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
