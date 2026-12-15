import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../../test/render-app';

const PIXEL =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36';

function simuler(userAgent: string): void {
  vi.stubGlobal('navigator', { userAgent, maxTouchPoints: 0 });
}

function ouvrirLaccueil(): void {
  renderApp({ slots: [], now: new Date('2026-12-16T08:00:00.000Z') });
}

const TEXTE = /Salon Éclat s'installe sur votre téléphone/;

describe("Proposition d'installation", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('se présente aux visiteurs sur téléphone', () => {
    simuler(PIXEL);
    ouvrirLaccueil();

    expect(screen.getByText(TEXTE)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voir comment' })).toHaveAttribute(
      'href',
      '/application',
    );
  });

  it('ne dérange pas les visiteurs sur ordinateur', () => {
    simuler(MAC);
    ouvrirLaccueil();

    expect(screen.queryByText(TEXTE)).toBeNull();
  });

  it('disparaît une fois écartée, et ne revient pas à la visite suivante', async () => {
    simuler(PIXEL);
    const premiere = renderApp({ slots: [], now: new Date('2026-12-16T08:00:00.000Z') });

    await userEvent.click(screen.getByRole('button', { name: 'Plus tard' }));
    expect(screen.queryByText(TEXTE)).toBeNull();

    premiere.unmount();
    ouvrirLaccueil();

    expect(screen.queryByText(TEXTE)).toBeNull();
  });
});
