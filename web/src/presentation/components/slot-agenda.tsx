import type { Slot } from '../../domain/entities/slot';
import { groupByDay } from '../slot-grouping';
import { SlotButton } from './slot-button';

interface SlotAgendaProps {
  slots: Slot[];
  reference: Date;
  onSelect: (slot: Slot) => void;
}

export function SlotAgenda({ slots, reference, onSelect }: SlotAgendaProps) {
  return (
    <div className="agenda">
      {groupByDay(slots).map((day) => (
        <section key={day.day} className="agenda-day">
          <h2>{day.label}</h2>
          <div className="agenda-slots">
            {day.slots.map((slot) => (
              <SlotButton
                key={slot.id}
                slot={slot}
                bookable={slot.isBookableAt(reference)}
                onSelect={onSelect}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
