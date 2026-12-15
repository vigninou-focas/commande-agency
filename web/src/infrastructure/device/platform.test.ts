import { describe, expect, it } from 'vitest';
import { detectAndroidMajorVersion, detectPlatform, type Platform } from './platform';

function agent(userAgent: string, maxTouchPoints = 0): Navigator {
  return { userAgent, maxTouchPoints } as Navigator;
}

const PIXEL =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1';
const IPAD_MASQUE =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15';
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

describe('detectPlatform', () => {
  const cas: Array<[string, Navigator, Platform]> = [
    ['un téléphone Android', agent(PIXEL), 'android'],
    ['un iPhone', agent(IPHONE), 'ios'],
    ['un iPad, qui se présente comme un Mac mais répond au toucher', agent(IPAD_MASQUE, 5), 'ios'],
    ['un Mac de bureau', agent(MAC), 'desktop'],
    ['un navigateur inconnu', agent('Mozilla/5.0'), 'desktop'],
  ];

  it.each(cas)('reconnaît %s', (_description, navigateur, attendu) => {
    expect(detectPlatform(navigateur)).toBe(attendu);
  });
});

describe('detectAndroidMajorVersion', () => {
  it('lit la version majeure annoncée', () => {
    expect(detectAndroidMajorVersion(agent(PIXEL))).toBe(14);
  });

  it('repère un appareil antérieur au minimum requis', () => {
    expect(detectAndroidMajorVersion(agent('Mozilla/5.0 (Linux; Android 6.0.1; SM-G920F)'))).toBe(6);
  });

  it("ne conclut rien hors d'Android", () => {
    expect(detectAndroidMajorVersion(agent(IPHONE))).toBeNull();
  });
});
