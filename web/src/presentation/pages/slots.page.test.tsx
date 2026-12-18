import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildSlot } from '../../test/fixtures';
import { renderApp } from '../../test/render-app';

const NOW = new Date(2026, 11, 16, 8, 0, 0);

function slotsOfTheDay() {
  return [
    buildSlot('slot-1', new Date(2026, 11, 16, 9, 0).toISOString()),
    buildSlot('slot-2', new Date(2026, 11, 16, 14, 0).toISOString(), false),
    buildSlot('slot-3', new Date(2026, 11, 17, 9, 0).toISOString()),
  ];
}

describe('Écran de réservation', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['Date'] });
    vi.setSystemTime(NOW);
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('regroupe les créneaux par journée', async () => {
    renderApp({ slots: slotsOfTheDay(), now: NOW });

    expect(await screen.findByRole('heading', { name: /16 décembre/ })).toBeVisible();
    expect(screen.getByRole('heading', { name: /17 décembre/ })).toBeVisible();
  });

  it("n'affiche que les créneaux libres lorsque le filtre est actif", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderApp({ slots: slotsOfTheDay(), now: NOW });

    expect(
      await screen.findByRole('button', { name: /16 décembre, 14:00 – 14:45 indisponible/ }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Libres uniquement' }));

    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: /16 décembre, 14:00 – 14:45 indisponible/ }),
      ).toBeNull();
    });
    expect(
      screen.getByRole('button', { name: /16 décembre, 09:00 – 09:45/ }),
    ).toBeVisible();
  });

  it("restreint l'agenda à l'horizon choisi", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    // Hors de la fenêtre de sept jours, dans celle de quatorze.
    const distant = buildSlot('slot-4', new Date(2026, 11, 28, 9, 0).toISOString());
    renderApp({ slots: [...slotsOfTheDay(), distant], now: NOW });

    expect(await screen.findByRole('heading', { name: /16 décembre/ })).toBeVisible();
    expect(screen.queryByRole('heading', { name: /28 décembre/ })).toBeNull();

    await user.click(screen.getByRole('button', { name: '14 jours' }));

    expect(await screen.findByRole('heading', { name: /28 décembre/ })).toBeVisible();
  });

  it('désactive les créneaux déjà pris', async () => {
    renderApp({ slots: slotsOfTheDay(), now: NOW });

    const taken = await screen.findByRole('button', { name: /16 décembre, 14:00 – 14:45 indisponible/ });
    expect(taken).toBeDisabled();
  });

  it('confirme une réservation et rafraîchit l\'agenda', async () => {
    const user = userEvent.setup();
    renderApp({ slots: slotsOfTheDay(), now: NOW });

    await user.click(
      await screen.findByRole('button', { name: /Réserver le créneau du .*16 décembre, 09:00 – 09:45/ }),
    );

    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nom'), 'Awa Diallo');
    await user.type(within(dialog).getByLabelText('Adresse e-mail'), 'awa@example.com');
    await user.click(within(dialog).getByRole('button', { name: 'Confirmer' }));

    expect(await screen.findByText(/Réservation confirmée/)).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('garde le bouton de confirmation inactif tant que la saisie est incomplète', async () => {
    const user = userEvent.setup();
    renderApp({ slots: slotsOfTheDay(), now: NOW });

    await user.click(
      await screen.findByRole('button', { name: /Réserver le créneau du .*16 décembre, 09:00 – 09:45/ }),
    );

    const dialog = screen.getByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: 'Confirmer' });
    expect(confirm).toBeDisabled();

    await user.type(within(dialog).getByLabelText('Nom'), 'Awa Diallo');
    await user.type(within(dialog).getByLabelText('Adresse e-mail'), 'awa@');
    expect(confirm).toBeDisabled();
  });

  it('affiche le conflit quand le créneau vient d\'être pris', async () => {
    const user = userEvent.setup();
    const slots = slotsOfTheDay();
    const { useCases } = renderApp({ slots, now: NOW });

    await useCases.bookSlot.execute({
      slotId: 'slot-1',
      customerName: 'Kofi Mensah',
      customerEmail: 'kofi@example.com',
    });

    await user.click(
      await screen.findByRole('button', { name: /Réserver le créneau du .*16 décembre, 09:00 – 09:45/ }),
    );
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nom'), 'Awa Diallo');
    await user.type(within(dialog).getByLabelText('Adresse e-mail'), 'awa@example.com');
    await user.click(within(dialog).getByRole('button', { name: 'Confirmer' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      /vient d'être réservé/,
    );
  });

  it("avertit et verrouille l'envoi quand l'adresse a atteint son plafond", async () => {
    const user = userEvent.setup();
    const libre = buildSlot('slot-5', new Date(2026, 11, 18, 9, 0).toISOString());
    const { useCases } = renderApp({
      slots: [...slotsOfTheDay(), libre],
      now: NOW,
      maxUpcomingBookings: 2,
    });

    for (const slotId of ['slot-1', 'slot-3']) {
      await useCases.bookSlot.execute({
        slotId,
        customerName: 'Awa Diallo',
        customerEmail: 'awa@example.com',
      });
    }

    await user.click(
      await screen.findByRole('button', {
        name: /Réserver le créneau du .*18 décembre, 09:00 – 09:45/,
      }),
    );

    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nom'), 'Awa Diallo');
    await user.type(within(dialog).getByLabelText('Adresse e-mail'), 'awa@example.com');

    expect(await within(dialog).findByText(/déjà 2 rendez-vous à venir/)).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Confirmer' })).toBeDisabled();
  });

  it("laisse réserver l'adresse qui n'a pas atteint son plafond", async () => {
    const user = userEvent.setup();
    const libre = buildSlot('slot-5', new Date(2026, 11, 18, 9, 0).toISOString());
    const { useCases } = renderApp({
      slots: [...slotsOfTheDay(), libre],
      now: NOW,
      maxUpcomingBookings: 2,
    });

    await useCases.bookSlot.execute({
      slotId: 'slot-1',
      customerName: 'Awa Diallo',
      customerEmail: 'awa@example.com',
    });

    await user.click(
      await screen.findByRole('button', {
        name: /Réserver le créneau du .*18 décembre, 09:00 – 09:45/,
      }),
    );

    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nom'), 'Awa Diallo');
    await user.type(within(dialog).getByLabelText('Adresse e-mail'), 'awa@example.com');

    // Le contrôle met un court instant à répondre : on attend qu'il ait eu
    // lieu, faute de quoi le test passerait sans rien vérifier.
    await waitFor(() => {
      expect(within(dialog).queryByText(/rendez-vous à venir/)).toBeNull();
    });
    expect(within(dialog).getByRole('button', { name: 'Confirmer' })).toBeEnabled();
  });

  it('invite à revenir quand aucun créneau n\'est ouvert', async () => {
    renderApp({ slots: [], now: NOW });

    expect(await screen.findByText(/Aucun créneau/)).toBeVisible();
  });
});
