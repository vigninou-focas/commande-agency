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

/**
 * Selon la version de Node qui héberge jsdom, `window.localStorage` est tantôt
 * le stockage de jsdom, tantôt un objet inerte dépourvu de `getItem` : Node
 * expose désormais sa propre implémentation, qui prend le pas sans être
 * utilisable ici. L'application encaisse cette absence sans broncher, mais les
 * tests qui vérifient ce qu'elle mémorise, eux, n'auraient plus rien à lire.
 *
 * On installe donc un stockage en mémoire dès que celui de l'hôte ne répond
 * pas au contrat, pour que la suite donne le même verdict d'une version de
 * Node à l'autre.
 */
function isUsableStorage(candidate: unknown): candidate is Storage {
  return typeof (candidate as Storage | undefined)?.clear === 'function';
}

if (!isUsableStorage(window.localStorage)) {
  const entries = new Map<string, string>();

  const storage: Storage = {
    get length() {
      return entries.size;
    },
    clear: () => entries.clear(),
    getItem: (key) => entries.get(key) ?? null,
    key: (index) => [...entries.keys()][index] ?? null,
    removeItem: (key) => void entries.delete(key),
    setItem: (key, value) => void entries.set(key, String(value)),
  };

  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: storage,
  });
}
