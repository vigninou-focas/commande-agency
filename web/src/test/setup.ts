import '@testing-library/jest-dom/vitest';

/**
 * jsdom n'implémente pas `matchMedia`. L'application s'en sert pour savoir si
 * elle tourne en application installée : hors navigateur réel, la réponse est
 * toujours non.
 */
if (typeof window.matchMedia !== 'function') {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
