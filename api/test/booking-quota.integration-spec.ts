import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Slot } from '../src/scheduling/domain/entities/slot.js';
import { BookingQuotaReachedError } from '../src/scheduling/domain/errors.js';
import { MAX_UPCOMING_BOOKINGS_PER_CUSTOMER } from '../src/scheduling/domain/services/booking-quota.js';
import { Customer } from '../src/scheduling/domain/value-objects/customer.js';
import { PrismaSlotRepository } from '../src/scheduling/infrastructure/persistence/prisma/prisma-slot.repository.js';
import { openTestConnection, slotAt, truncateAll } from './support/integration-database.js';

const PLACED_AT = new Date('2026-12-16T08:00:00.000Z');
const AWA = ['Awa Diallo', 'awa@example.com'] as const;

/**
 * Le quota est compté puis appliqué. Entre les deux, une autre transaction peut
 * insérer : seule une base peut arbitrer cette course, et une suite en mémoire
 * ne la verrait jamais. C'est le même angle mort qui avait laissé passer le
 * défaut de traduction du conflit de créneau.
 */
describe('Quota de réservations sur PostgreSQL', () => {
  const connection = openTestConnection();
  const slots = new PrismaSlotRepository(connection);
  const limite = MAX_UPCOMING_BOOKINGS_PER_CUSTOMER;

  /** Crée `nombre` créneaux à venir, déjà enregistrés et libres. */
  async function agendaLibre(nombre: number): Promise<Slot[]> {
    const creneaux = Array.from({ length: nombre }, (_, index) =>
      slotAt(`2026-12-${String(17 + index).padStart(2, '0')}T09:00:00.000Z`),
    );
    for (const creneau of creneaux) {
      await slots.save(creneau);
    }

    return creneaux;
  }

  function reserver(
    creneau: Slot,
    nom: string,
    email: string,
    posee: Date = PLACED_AT,
  ): Promise<void> {
    creneau.book(Customer.create(nom, email), posee);

    return slots.save(creneau);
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

  it(`ne retient que ${limite} réservations parmi ${limite + 2} lancées ensemble`, async () => {
    const agenda = await agendaLibre(limite + 2);

    // Toutes les demandes partent avant que la première n'aboutisse : elles
    // atteignent la base dans la même fenêtre, ce qui est tout l'objet du test.
    const issues = await Promise.allSettled(
      agenda.map((creneau) => reserver(creneau, ...AWA)),
    );

    const retenues = issues.filter((issue) => issue.status === 'fulfilled');
    const refusees = issues.flatMap((issue) =>
      issue.status === 'rejected' ? [issue.reason] : [],
    );

    expect(retenues).toHaveLength(limite);
    expect(refusees).toHaveLength(2);
    for (const refus of refusees) {
      expect(refus).toBeInstanceOf(BookingQuotaReachedError);
    }
    expect(await connection.client.booking.count()).toBe(limite);
  });

  it('ne compte pas les rendez-vous passés', async () => {
    // Un client fidèle, qui a pris ses rendez-vous l'un après l'autre. Chaque
    // demande est posée la veille du créneau visé, donc à un moment où les
    // précédents sont déjà honorés : il n'a jamais détenu plus d'un rendez-vous
    // à venir, et n'a donc jamais approché le plafond.
    const passes = [
      ['2026-12-10T09:00:00.000Z', '2026-12-09T10:00:00.000Z'],
      ['2026-12-11T09:00:00.000Z', '2026-12-10T10:00:00.000Z'],
      ['2026-12-12T09:00:00.000Z', '2026-12-11T10:00:00.000Z'],
    ] as const;

    for (const [debut, posee] of passes) {
      const passe = slotAt(debut);
      await slots.save(passe);
      await reserver(passe, ...AWA, new Date(posee));
    }

    const [aVenir] = await agendaLibre(1);

    await expect(reserver(aVenir!, ...AWA)).resolves.toBeUndefined();
    expect(await connection.client.booking.count()).toBe(passes.length + 1);
  });

  it("ne gêne pas les réservations d'un autre client", async () => {
    const agenda = await agendaLibre(limite + 1);

    for (const creneau of agenda.slice(0, limite)) {
      await reserver(creneau, ...AWA);
    }

    await expect(
      reserver(agenda[limite]!, 'Kofi Mensah', 'kofi@example.com'),
    ).resolves.toBeUndefined();
    expect(await connection.client.booking.count()).toBe(limite + 1);
  });
});
