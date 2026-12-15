import { useState } from 'react';
import { Link } from 'react-router';
import { detectPlatform, isRunningInstalled } from '../../infrastructure/device/platform';
import { rememberInvitationDismissed, wasInvitationDismissed } from '../install-invitation';

/**
 * Proposition discrète, affichée aux visiteurs sur téléphone : l'application
 * existe, et elle s'installe. Une fois écartée, elle ne revient pas.
 *
 * Elle ne décide de rien : elle mène à la page d'installation, qui expose
 * toutes les options. Sur ordinateur et dans l'application déjà installée,
 * elle n'a pas lieu d'être.
 */
export function InstallInvitation() {
  const [visible, setVisible] = useState(
    () => detectPlatform() !== 'desktop' && !isRunningInstalled() && !wasInvitationDismissed(),
  );

  if (!visible) {
    return null;
  }

  function dismiss(): void {
    rememberInvitationDismissed();
    setVisible(false);
  }

  return (
    <aside className="invitation">
      <p className="invitation-text">
        Salon Éclat s'installe sur votre téléphone, pour retrouver vos rendez-vous d'un geste.
      </p>
      <div className="invitation-actions">
        <Link className="invitation-link" to="/application" onClick={dismiss}>
          Voir comment
        </Link>
        <button type="button" className="invitation-dismiss" onClick={dismiss}>
          Plus tard
        </button>
      </div>
    </aside>
  );
}
