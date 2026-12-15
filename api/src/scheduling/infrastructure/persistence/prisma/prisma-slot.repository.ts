import { SlotAlreadyBookedError } from '../../../domain/errors.js';
import { Slot } from '../../../domain/entities/slot.js';
import {
  SlotRepository,
  type SlotSearchCriteria,
} from '../../../domain/repositories/slot.repository.js';
import { SlotId } from '../../../domain/value-objects/slot-id.js';
import { Prisma } from './generated/client.js';
import { PrismaConnection } from './prisma-connection.js';
import { toDomainSlot } from './slot.mapper.js';

export class PrismaSlotRepository extends SlotRepository {
  constructor(private readonly connection: PrismaConnection) {
    super();
  }

  async findById(id: SlotId): Promise<Slot | null> {
    const record = await this.connection.client.slot.findUnique({
      where: { id: id.value },
      include: { booking: true },
    });

    return record === null ? null : toDomainSlot(record);
  }

  async search(criteria: SlotSearchCriteria): Promise<Slot[]> {
    const records = await this.connection.client.slot.findMany({
      where: {
        startsAt: { gte: criteria.from, lte: criteria.to },
        ...(criteria.onlyAvailable === true ? { booking: { is: null } } : {}),
      },
      include: { booking: true },
      orderBy: { startsAt: 'asc' },
    });

    return records.map(toDomainSlot);
  }

  async save(slot: Slot): Promise<void> {
    const booking = slot.booking;
    const startsAt = slot.period.startsAt;
    const endsAt = slot.period.endsAt;

    try {
      await this.connection.client.$transaction(async (tx) => {
        await tx.slot.upsert({
          where: { id: slot.id.value },
          create: { id: slot.id.value, startsAt, endsAt },
          update: { startsAt, endsAt },
        });

        if (booking === null) {
          return;
        }

        // Insertion stricte : l'index unique sur bookings.slot_id est ce qui
        // départage deux clients qui réservent le même créneau en même temps.
        await tx.booking.create({
          data: {
            id: booking.id.value,
            slotId: slot.id.value,
            customerName: booking.customer.name.value,
            customerEmail: booking.customer.email.value,
            placedAt: booking.placedAt,
          },
        });
      });
    } catch (error) {
      if (isSlotAlreadyTaken(error)) {
        throw new SlotAlreadyBookedError();
      }
      throw error;
    }
  }
}

function isSlotAlreadyTaken(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return false;
  }

  return describeConstraint(error.meta).includes('slot_id');
}

/**
 * Selon le driver, Prisma remonte soit les colonnes fautives, soit le nom de la
 * contrainte dans `target`. L'adaptateur `pg`, lui, ne renseigne pas `target` :
 * l'index violé n'apparaît qu'au fond de l'erreur remontée par le pilote.
 */
function describeConstraint(meta: Record<string, unknown> | undefined): string {
  const target = meta?.['target'];
  if (Array.isArray(target)) {
    return target.join(',');
  }
  if (typeof target === 'string') {
    return target;
  }

  const driverError = asRecord(meta?.['driverAdapterError']);
  const constraint = asRecord(asRecord(driverError?.['cause'])?.['constraint']);
  const index = constraint?.['index'];

  return typeof index === 'string' ? index : '';
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : undefined;
}
