import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Slot } from '../src/scheduling/domain/entities/slot.js';
import { SlotAlreadyBookedError } from '../src/scheduling/domain/errors.js';
import { Customer } from '../src/scheduling/domain/value-objects/customer.js';
import { SlotId } from '../src/scheduling/domain/value-objects/slot-id.js';
import { TimeRange } from '../src/scheduling/domain/value-objects/time-range.js';
import { PrismaSlotRepository } from '../src/scheduling/infrastructure/persistence/prisma/prisma-slot.repository.js';
import { openTestConnection, slotAt, truncateAll } from './support/integration-database.js';

const PLACED_AT = new Date('2026-12-16T08:00:00.000Z');

/** Horodatages relus en SQL brut, hors de toute conversion par Prisma. */
interface StoredTimestamps {
  startsAt: string;
  endsAt: string;
}

describe('PrismaSlotRepository sur PostgreSQL', () => {
  const connection = openTestConnection();
  const slots = new PrismaSlotRepository(connection);

  async function reload(id: SlotId): Promise<Slot> {
    const found = await slots.findById(id);
    if (found === null) {
      throw new Error(`Le créneau ${id.value} a disparu de la base.`);
    }

    return found;
  }

  beforeAll(async () => {
    await connection.client.$connect();
  });

  afterAll(async () => {
    await connection.client.$disconnect();
  });

  beforeEach(async () => {
    await truncateAll(connection);
  });

  describe('aller-retour', () => {
    it("relit un créneau libre à l'identique", async () => {
      const slot = slotAt('2026-12-16T09:00:00.000Z');

      await slots.save(slot);
      const stored = await reload(slot.id);

      expect(stored.id.value).toBe(slot.id.value);
      expect(stored.period.startsAt.toISOString()).toBe('2026-12-16T09:00:00.000Z');
      expect(stored.period.endsAt.toISOString()).toBe('2026-12-16T09:45:00.000Z');
      expect(stored.period.durationInMinutes).toBe(45);
      expect(stored.isAvailable).toBe(true);
    });

    it('relit la réservation portée par le créneau', async () => {
      const slot = slotAt('2026-12-16T09:00:00.000Z');
      const customer = Customer.create('Awa Diallo', 'AWA@Example.com');
      const booking = slot.book(customer, PLACED_AT);

      await slots.save(slot);
      const stored = await reload(slot.id);

      expect(stored.isAvailable).toBe(false);
      expect(stored.booking?.id.value).toBe(booking.id.value);
      expect(stored.booking?.slotId.equals(slot.id)).toBe(true);
      expect(stored.booking?.customer.name.value).toBe('Awa Diallo');
      expect(stored.booking?.customer.email.value).toBe('awa@example.com');
      expect(stored.booking?.placedAt.toISOString()).toBe(PLACED_AT.toISOString());
    });

    it("écrit l'instant UTC dans la colonne, sans décalage de fuseau", async () => {
      // La colonne est un `timestamp(3)` sans fuseau, et non un `timestamptz` :
      // l'adaptateur Prisma réinterprétait alors l'instant dans le fuseau du
      // serveur et décalait les créneaux d'une heure. Le texte lu en SQL brut
      // doit donc reproduire l'heure UTC telle quelle.
      await slots.save(slotAt('2026-12-16T09:00:00.000Z'));

      const rows = await connection.client.$queryRaw<StoredTimestamps[]>`
        SELECT to_char(starts_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') AS "startsAt",
               to_char(ends_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS') AS "endsAt"
        FROM slots
      `;

      expect(rows).toEqual([
        { startsAt: '2026-12-16T09:00:00.000', endsAt: '2026-12-16T09:45:00.000' },
      ]);
    });

    it('conserve un créneau construit dans le fuseau du serveur', async () => {
      // Le planificateur raisonne en heure locale : si la conversion dérape,
      // l'écart se voit ici et nulle part ailleurs.
      const localOpening = new Date(2026, 11, 16, 9, 0, 0, 0);
      const closing = new Date(localOpening.getTime() + 45 * 60_000);
      const slot = Slot.open(TimeRange.create(localOpening, closing));

      await slots.save(slot);
      const stored = await reload(slot.id);

      expect(stored.period.startsAt.getTime()).toBe(localOpening.getTime());
      expect(stored.period.startsAt.getHours()).toBe(9);
    });
  });

  describe("contrainte d'unicité sur slot_id", () => {
    it("ne retient qu'une seule de deux réservations concurrentes", async () => {
      const slot = slotAt('2026-12-16T09:00:00.000Z');
      await slots.save(slot);

      const [awa, kofi] = await Promise.all([reload(slot.id), reload(slot.id)]);
      awa.book(Customer.create('Awa Diallo', 'awa@example.com'), PLACED_AT);
      kofi.book(Customer.create('Kofi Mensah', 'kofi@example.com'), PLACED_AT);

      const outcomes = await Promise.allSettled([slots.save(awa), slots.save(kofi)]);
      const failures = outcomes.flatMap((outcome) =>
        outcome.status === 'rejected' ? [outcome.reason] : [],
      );

      expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
      expect(failures).toHaveLength(1);
      // Le code P2002 remonté par Prisma doit arriver au domaine traduit, sinon
      // l'API répond 500 au lieu du 409 attendu.
      expect(failures[0]).toBeInstanceOf(SlotAlreadyBookedError);
      expect(await connection.client.booking.count()).toBe(1);
    });

    it('refuse une seconde réservation posée après coup', async () => {
      const slot = slotAt('2026-12-16T09:00:00.000Z');
      await slots.save(slot);

      const first = await reload(slot.id);
      first.book(Customer.create('Awa Diallo', 'awa@example.com'), PLACED_AT);
      await slots.save(first);

      // Agrégat chargé avant la réservation de l'autre client : la mémoire le
      // croit libre, seule la base peut trancher.
      const stale = Slot.restore({ id: slot.id, period: slot.period, booking: null });
      stale.book(Customer.create('Kofi Mensah', 'kofi@example.com'), PLACED_AT);

      await expect(slots.save(stale)).rejects.toBeInstanceOf(SlotAlreadyBookedError);
      expect(await connection.client.booking.count()).toBe(1);
    });
  });

  describe('search', () => {
    let yesterday: Slot;
    let morning: Slot;
    let afternoon: Slot;

    beforeEach(async () => {
      yesterday = slotAt('2026-12-15T09:00:00.000Z');
      morning = slotAt('2026-12-16T09:00:00.000Z');
      afternoon = slotAt('2026-12-16T14:00:00.000Z');
      morning.book(Customer.create('Awa Diallo', 'awa@example.com'), PLACED_AT);

      // Insertion volontairement désordonnée : le tri doit venir du SQL.
      for (const slot of [afternoon, yesterday, morning]) {
        await slots.save(slot);
      }
    });

    it('trie les créneaux par heure de début', async () => {
      const found = await slots.search({});

      expect(found.map((slot) => slot.id.value)).toEqual([
        yesterday.id.value,
        morning.id.value,
        afternoon.id.value,
      ]);
    });

    it('applique la borne basse from, bornes incluses', async () => {
      const found = await slots.search({ from: morning.period.startsAt });

      expect(found.map((slot) => slot.id.value)).toEqual([
        morning.id.value,
        afternoon.id.value,
      ]);
    });

    it('applique la borne haute to, bornes incluses', async () => {
      const found = await slots.search({ to: morning.period.startsAt });

      expect(found.map((slot) => slot.id.value)).toEqual([
        yesterday.id.value,
        morning.id.value,
      ]);
    });

    it('ne garde que les créneaux libres avec onlyAvailable', async () => {
      const found = await slots.search({ onlyAvailable: true });

      expect(found.map((slot) => slot.id.value)).toEqual([
        yesterday.id.value,
        afternoon.id.value,
      ]);
    });

    it('combine les bornes et la disponibilité', async () => {
      const found = await slots.search({
        from: morning.period.startsAt,
        to: afternoon.period.startsAt,
        onlyAvailable: true,
      });

      expect(found.map((slot) => slot.id.value)).toEqual([afternoon.id.value]);
    });

    it('renvoie une liste vide quand aucun créneau ne tombe dans la fenêtre', async () => {
      const found = await slots.search({ from: new Date('2027-01-01T00:00:00.000Z') });

      expect(found).toEqual([]);
    });
  });
});
