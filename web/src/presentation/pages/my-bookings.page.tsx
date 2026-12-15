import { useCallback, useId, useState, type FormEvent } from 'react';
import { EmailAddress } from '../../domain/value-objects/email-address';
import { BookingCard } from '../components/booking-card';
import { StatusMessage } from '../components/status-message';
import { useUseCases } from '../container';
import { useAsync } from '../hooks/use-async';
import { useNow } from '../hooks/use-now';
import { readLastEmail, rememberLastEmail } from '../last-email';

export function MyBookingsPage() {
  const { listCustomerBookings } = useUseCases();
  const now = useNow();
  const emailId = useId();

  const [draftEmail, setDraftEmail] = useState(readLastEmail);
  const [searchedEmail, setSearchedEmail] = useState(() => {
    const remembered = readLastEmail();
    return EmailAddress.isValid(remembered) ? remembered : '';
  });

  const load = useCallback(
    () =>
      searchedEmail === ''
        ? Promise.resolve([])
        : listCustomerBookings.execute(searchedEmail),
    [listCustomerBookings, searchedEmail],
  );
  const bookings = useAsync(searchedEmail === '' ? null : load);

  const search = (event: FormEvent) => {
    event.preventDefault();
    rememberLastEmail(draftEmail);
    setSearchedEmail(draftEmail);
  };

  return (
    <section>
      <p className="overline">Suivi</p>
      <h1>Mes réservations</h1>
      <p className="lead">
        Retrouvez vos rendez-vous à partir de l'adresse utilisée pour réserver.
      </p>

      <form onSubmit={search} className="email-form" noValidate>
        <label htmlFor={emailId}>Adresse e-mail</label>
        <div className="email-row">
          <input
            id={emailId}
            type="email"
            name="email"
            autoComplete="email"
            placeholder="vous@exemple.com"
            value={draftEmail}
            onChange={(event) => setDraftEmail(event.target.value)}
          />
          <button type="submit" disabled={!EmailAddress.isValid(draftEmail)}>
            Rechercher
          </button>
        </div>
      </form>

      {bookings.isLoading && <StatusMessage tone="info">Recherche en cours...</StatusMessage>}

      {bookings.error !== undefined && (
        <StatusMessage tone="error">{bookings.error}</StatusMessage>
      )}

      {bookings.data?.length === 0 && searchedEmail !== '' && (
        <StatusMessage tone="info">
          Aucune réservation trouvée pour cette adresse.
        </StatusMessage>
      )}

      {bookings.data !== undefined && bookings.data.length > 0 && (
        <div className="booking-list">
          {bookings.data.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              upcoming={booking.isUpcomingAt(now)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
