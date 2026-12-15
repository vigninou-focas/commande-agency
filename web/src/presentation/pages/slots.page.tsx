import { useCallback, useState } from 'react';
import type { Slot } from '../../domain/entities/slot';
import { AgendaFiltersBar, type AgendaFilters } from '../components/agenda-filters';
import { BookingDialog, type BookingFormValues } from '../components/booking-dialog';
import { SlotAgenda } from '../components/slot-agenda';
import { StatusMessage } from '../components/status-message';
import { useUseCases } from '../container';
import { errorMessage } from '../error-message';
import { useAsync } from '../hooks/use-async';
import { useNow } from '../hooks/use-now';
import { formatDay, formatPeriod } from '../formatting';
import { readLastEmail, rememberLastEmail } from '../last-email';

export function SlotsPage() {
  const { listAvailableSlots, bookSlot } = useUseCases();
  const now = useNow();

  const [filters, setFilters] = useState<AgendaFilters>({
    onlyAvailable: false,
    horizonInDays: 7,
  });

  const load = useCallback(
    () =>
      listAvailableSlots.execute({
        onlyAvailable: filters.onlyAvailable,
        withinDays: filters.horizonInDays,
      }),
    [listAvailableSlots, filters.onlyAvailable, filters.horizonInDays],
  );
  const agenda = useAsync(load);

  const [selected, setSelected] = useState<Slot | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string>();
  const [confirmation, setConfirmation] = useState<string>();

  const openDialog = (slot: Slot) => {
    setBookingError(undefined);
    setConfirmation(undefined);
    setSelected(slot);
  };

  const closeDialog = () => {
    setSelected(null);
    setBookingError(undefined);
  };

  const submit = async (slot: Slot, values: BookingFormValues) => {
    setIsSubmitting(true);
    setBookingError(undefined);

    try {
      const booking = await bookSlot.execute({ slotId: slot.id, ...values });
      rememberLastEmail(booking.customerEmail);
      setSelected(null);
      setConfirmation(
        `Réservation confirmée pour le ${formatDay(booking.period.startsAt)} à ${formatPeriod(booking.period)}.`,
      );
      agenda.reload();
    } catch (cause: unknown) {
      setBookingError(errorMessage(cause));
      // Le créneau vient d'être pris par quelqu'un d'autre : l'agenda affiché
      // n'est plus à jour.
      agenda.reload();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section>
      <p className="overline">Réservation</p>
      <h1>Choisir un créneau</h1>
      <p className="lead">Choisissez l'heure qui vous convient.</p>

      <AgendaFiltersBar value={filters} onChange={setFilters} />

      {confirmation !== undefined && (
        <StatusMessage tone="success">{confirmation}</StatusMessage>
      )}

      {agenda.isLoading && <StatusMessage tone="info">Chargement de l'agenda...</StatusMessage>}

      {agenda.error !== undefined && (
        <>
          <StatusMessage tone="error">{agenda.error}</StatusMessage>
          <button type="button" onClick={agenda.reload}>
            Réessayer
          </button>
        </>
      )}

      {agenda.data?.length === 0 && (
        <StatusMessage tone="info">
          {filters.onlyAvailable
            ? "Aucun créneau libre sur cette période. Élargissez l'horizon ou revenez plus tard."
            : "Aucun créneau n'est ouvert pour le moment. Revenez un peu plus tard."}
        </StatusMessage>
      )}

      {agenda.data !== undefined && agenda.data.length > 0 && (
        <SlotAgenda slots={agenda.data} reference={now} onSelect={openDialog} />
      )}

      {selected !== null && (
        <BookingDialog
          slot={selected}
          defaultEmail={readLastEmail()}
          isSubmitting={isSubmitting}
          error={bookingError}
          onSubmit={(values) => void submit(selected, values)}
          onClose={closeDialog}
        />
      )}
    </section>
  );
}
