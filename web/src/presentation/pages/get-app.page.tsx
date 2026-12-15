import { useMemo, useState } from 'react';
import { androidPackageUrl } from '../../infrastructure/config/env';
import {
  detectAndroidMajorVersion,
  detectPlatform,
  MINIMUM_ANDROID_VERSION,
} from '../../infrastructure/device/platform';
import { useInstallPrompt } from '../hooks/use-install-prompt';

/**
 * Deux manières d'emporter le salon : l'application Android, et l'installation
 * de la version web, qui ne dépend ni du système ni de sa version.
 *
 * L'appareil détecté ne sert qu'à mettre une option en avant. Les deux restent
 * affichées quoi qu'il arrive : une reconnaissance erronée doit coûter un clic
 * de plus, jamais l'accès.
 */
export function GetAppPage() {
  const platform = useMemo(() => detectPlatform(), []);
  const androidVersion = useMemo(() => detectAndroidMajorVersion(), []);
  const packageUrl = androidPackageUrl();
  const offer = useInstallPrompt();
  const [outcome, setOutcome] = useState<string | null>(null);

  const androidTooOld = androidVersion !== null && androidVersion < MINIMUM_ANDROID_VERSION;
  const androidFirst = platform === 'android' && packageUrl !== null && !androidTooOld;

  async function requestInstall(): Promise<void> {
    const result = await offer.install();

    setOutcome(
      result === 'accepted'
        ? "L'application est en cours d'installation."
        : result === 'dismissed'
          ? 'Installation annulée. Vous pouvez la relancer à tout moment.'
          : "Votre navigateur ne propose pas l'installation automatique. Utilisez son menu, entrée « Installer » ou « Ajouter à l'écran d'accueil ».",
    );
  }

  const webOption = (
    <article className="option">
      <p className="option-rank">{androidFirst ? 'Autre possibilité' : 'Recommandé'}</p>
      <h2>Installer la version web</h2>
      <p>
        La même interface, installée depuis le navigateur : elle s'ouvre en plein écran, depuis
        l'écran d'accueil, sans barre d'adresse. Rien à télécharger, et aucune version de système
        requise.
      </p>

      {offer.installed ? (
        <p className="option-note option-note--done">
          Déjà installée : vous consultez cette page depuis l'application.
        </p>
      ) : platform === 'ios' ? (
        <ol className="option-steps">
          <li>
            Touchez <strong>Partager</strong> dans la barre de Safari.
          </li>
          <li>
            Choisissez <strong>Sur l'écran d'accueil</strong>.
          </li>
          <li>
            Confirmez par <strong>Ajouter</strong>.
          </li>
        </ol>
      ) : (
        <>
          <button type="button" className="primary" onClick={requestInstall}>
            Installer sur cet appareil
          </button>
          {!offer.available && (
            <p className="option-note">
              Si rien ne se passe, votre navigateur propose l'installation depuis son propre menu.
            </p>
          )}
        </>
      )}

      {outcome !== null && (
        <p className="option-note" role="status">
          {outcome}
        </p>
      )}
    </article>
  );

  const androidOption = packageUrl === null ? null : (
    <article className="option">
      <p className="option-rank">{androidFirst ? 'Recommandé pour votre appareil' : 'Android'}</p>
      <h2>Application Android</h2>
      <p>
        L'application React Native, en un seul fichier valable pour tous les processeurs Android.
        Il n'y a donc qu'une version à télécharger, quel que soit le téléphone.
      </p>

      <a className="primary" href={packageUrl} download>
        Télécharger l'APK
      </a>

      <p className="option-note">
        Android 7.0 ou plus récent, soit tout appareil sorti depuis 2016.
        {androidTooOld && (
          <>
            {' '}
            <strong>
              Votre appareil annonce Android {androidVersion} : il est antérieur à ce minimum.
              Préférez l'installation de la version web, ci-dessous.
            </strong>
          </>
        )}
      </p>

      {platform === 'android' && !androidTooOld && (
        <p className="option-note">
          À l'ouverture du fichier, Android demande d'autoriser votre navigateur à installer des
          applications : c'est la procédure normale hors Play Store.
        </p>
      )}

      {platform === 'ios' && (
        <p className="option-note">
          Un APK ne s'installe pas sur iPhone ni sur iPad. L'installation de la version web, plus
          haut, y est l'équivalent.
        </p>
      )}
    </article>
  );

  return (
    <section>
      <p className="overline">Installation</p>
      <h1>Emporter le salon avec soi</h1>
      <p className="lead">
        {platform === 'desktop'
          ? "Les deux applications s'installent depuis un téléphone. Ouvrez cette page sur le vôtre, ou installez la version web sur cet ordinateur."
          : 'Choisissez la façon dont vous préférez retrouver vos rendez-vous.'}
      </p>

      <div className="options">
        {androidFirst ? (
          <>
            {androidOption}
            {webOption}
          </>
        ) : (
          <>
            {webOption}
            {androidOption}
          </>
        )}
      </div>
    </section>
  );
}
