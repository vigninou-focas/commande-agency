import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildSlot } from '../../test/fixtures';
import { renderApp } from '../../test/render-app';

const NOW = new Date(2026, 11, 16, 8, 0, 0);

describe('Écran des réservations du client', () => {
  const slots = [buildSlot('slot-1', new Date(2026, 11, 16, 9, 0).toISOString())];

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['Date'] });
    vi.setSystemTime(NOW);
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('attend une adresse valide avant d\'autoriser la recherche', async () => {
    const user = userEvent.setup();
    renderApp({ slots, now: NOW, route: '/reservations' });

    const search = screen.getByRole('button', { name: 'Rechercher' });
    expect(search).toBeDisabled();

    await user.type(screen.getByLabelText('Adresse e-mail'), 'awa@example.com');
    expect(search).toBeEnabled();
  });

  it('affiche les réservations trouvées', async () => {
    const user = userEvent.setup();
    const { useCases } = renderApp({ slots, now: NOW, route: '/reservations' });

    await useCases.bookSlot.execute({
      slotId: 'slot-1',
      customerName: 'Awa Diallo',
      customerEmail: 'awa@example.com',
    });

    await user.type(screen.getByLabelText('Adresse e-mail'), 'awa@example.com');
    await user.click(screen.getByRole('button', { name: 'Rechercher' }));

    expect(await screen.findByText('Awa Diallo')).toBeVisible();
    expect(screen.getByText('09:00 – 09:45')).toBeVisible();
  });

  it('indique l\'absence de réservation pour une adresse inconnue', async () => {
    const user = userEvent.setup();
    renderApp({ slots, now: NOW, route: '/reservations' });

    await user.type(screen.getByLabelText('Adresse e-mail'), 'inconnu@example.com');
    await user.click(screen.getByRole('button', { name: 'Rechercher' }));

    expect(await screen.findByText(/Aucune réservation trouvée/)).toBeVisible();
  });
});
