import type { Slot } from '../../domain/entities/slot';
import { dayLabel, formatPeriod } from '../formatting';

interface SlotButtonProps {
  slot: Slot;
  bookable: boolean;
  onSelect: (slot: Slot) => void;
}

export function SlotButton({ slot, bookable, onSelect }: SlotButtonProps) {
  const period = formatPeriod(slot.period);
  const day = dayLabel(slot.period.startsAt);

  return (
    <button
      type="button"
      className={bookable ? 'slot slot-free' : 'slot slot-taken'}
      disabled={!bookable}
      onClick={() => onSelect(slot)}
      aria-label={
        bookable
          ? `Réserver le créneau du ${day}, ${period}`
          : `Créneau du ${day}, ${period} indisponible`
      }
    >
      <span className="slot-time">{period}</span>
      <span className="slot-state">{bookable ? 'Libre' : 'Pris'}</span>
    </button>
  );
}
