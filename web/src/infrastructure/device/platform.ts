/**
 * Reconnaissance de l'appareil, pour orienter le visiteur vers le mode
 * d'installation qui lui convient.
 *
 * Volontairement sommaire. La détection sert à mettre en avant une option,
 * jamais à en interdire une : toutes restent accessibles quelle que soit la
 * réponse, de sorte qu'une erreur de reconnaissance coûte un clic, pas l'accès.
 */

export type Platform = 'android' | 'ios' | 'desktop';

/** Version d'Android requise par React Native 0.88, soit Android 7.0 (2016). */
export const MINIMUM_ANDROID_VERSION = 7;

export function detectPlatform(agent: Navigator = navigator): Platform {
  const signature = agent.userAgent;

  if (/android/i.test(signature)) {
    return 'android';
  }

  if (/iphone|ipad|ipod/i.test(signature)) {
    return 'ios';
  }

  // Depuis iPadOS 13, un iPad se présente comme un Mac de bureau. L'écran
  // tactile est ce qui l'en distingue encore.
  if (/macintosh/i.test(signature) && agent.maxTouchPoints > 1) {
    return 'ios';
  }

  return 'desktop';
}

/**
 * Version majeure d'Android, quand le navigateur la publie.
 *
 * Chrome ne la publie plus fidèlement : depuis la réduction de l'en-tête
 * `User-Agent`, il annonce « Android 10 » sur toutes les versions récentes. La
 * valeur ne sert donc qu'à écarter les appareils franchement trop anciens, qui
 * eux portent des navigateurs antérieurs à cette réduction et annoncent leur
 * vraie version. Au-dessus du plancher, on n'affirme rien de plus que ce que
 * l'on sait.
 */
export function detectAndroidMajorVersion(agent: Navigator = navigator): number | null {
  const found = /android (\d+)/i.exec(agent.userAgent);

  return found === null ? null : Number(found[1]);
}

/** Vrai lorsque la page tourne déjà en application installée. */
export function isRunningInstalled(view: Window = window): boolean {
  return view.matchMedia('(display-mode: standalone)').matches;
}
