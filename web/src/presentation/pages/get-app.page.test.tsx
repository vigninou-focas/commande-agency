import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../../test/render-app';

const APK = 'https://exemple.test/salon-eclat.apk';

const PIXEL =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const ANDROID_ANCIEN = 'Mozilla/5.0 (Linux; Android 6.0.1; SM-G920F) AppleWebKit/537.36';
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36';

function simuler(userAgent: string): void {
  vi.stubGlobal('navigator', { userAgent, maxTouchPoints: 0 });
}

function ouvrirLaPage(): void {
  renderApp({ slots: [], now: new Date('2026-12-16T08:00:00.000Z'), route: '/application' });
}

describe("Page d'installation", () => {
  beforeEach(() => {
    vi.stubEnv('VITE_APK_URL', APK);
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('met en avant l’application Android sur un téléphone Android', () => {
    simuler(PIXEL);
    ouvrirLaPage();

    const options = screen.getAllByRole('heading', { level: 2 });

    expect(options[0]).toHaveTextContent('Application Android');
    expect(screen.getByText('Recommandé pour votre appareil')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: "Télécharger l'APK" })).toHaveAttribute('href', APK);
  });

  it('propose un seul fichier, sans choix de version à faire', () => {
    simuler(PIXEL);
    ouvrirLaPage();

    expect(
      screen.getByText(/un seul fichier valable pour tous les processeurs Android/i),
    ).toBeInTheDocument();
  });

  it('écarte l’APK et détaille le menu de partage sur iPhone', () => {
    simuler(IPHONE);
    ouvrirLaPage();

    const options = screen.getAllByRole('heading', { level: 2 });

    expect(options[0]).toHaveTextContent('Installer la version web');
    expect(screen.getByText(/Sur l'écran d'accueil/)).toBeInTheDocument();
    expect(screen.getByText(/ne s'installe pas sur iPhone/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Installer sur cet appareil/ })).toBeNull();
  });

  it('avertit lorsque la version d’Android est antérieure au minimum', () => {
    simuler(ANDROID_ANCIEN);
    ouvrirLaPage();

    const options = screen.getAllByRole('heading', { level: 2 });

    expect(options[0]).toHaveTextContent('Installer la version web');
    expect(screen.getByText(/annonce Android 6 : il est antérieur à ce minimum/)).toBeInTheDocument();
  });

  it('invite à ouvrir la page sur un téléphone depuis un ordinateur', () => {
    simuler(MAC);
    ouvrirLaPage();

    expect(screen.getByText(/Ouvrez cette page sur le vôtre/)).toBeInTheDocument();
  });

  it('se limite à l’installation web quand aucun APK n’est publié', () => {
    vi.stubEnv('VITE_APK_URL', '');
    simuler(PIXEL);
    ouvrirLaPage();

    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1);
    expect(screen.queryByRole('link', { name: "Télécharger l'APK" })).toBeNull();
  });
});
