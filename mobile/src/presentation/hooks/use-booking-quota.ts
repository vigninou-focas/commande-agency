import { useEffect, useState } from 'react';
import { QuotaStatus } from '../../domain/services/booking-quota';
import { EmailAddress } from '../../domain/value-objects/email-address';
import { useUseCases } from '../container';

/** Laisse la frappe se poser avant d'interroger l'API. */
const SETTLE_DELAY_IN_MS = 300;

interface SettledQuota {
  /** Adresse à laquelle ce résultat se rapporte, et à elle seule. */
  email: string;
  status: QuotaStatus;
}

/**
 * Renseigne l'écran de réservation sur le plafond de rendez-vous d'une adresse,
 * afin qu'il avertisse avant l'envoi plutôt qu'après le refus.
 *
 * Renvoie `null` tant qu'il n'y a rien à dire : adresse incomplète, réponse en
 * cours, ou contrôle en échec. Ce dernier cas est volontaire — si l'API ne
 * répond pas à cette question, mieux vaut laisser l'utilisateur tenter sa
 * chance que lui barrer la route sur un doute. L'API, elle, tranchera.
 *
 * Le résultat est conservé avec l'adresse qu'il concerne et n'est rendu que
 * pour celle-ci : corriger une lettre efface l'avertissement sur-le-champ, sans
 * attendre la réponse suivante.
 */
export function useBookingQuota(email: string): QuotaStatus | null {
  const { checkBookingQuota } = useUseCases();
  const [settled, setSettled] = useState<SettledQuota | null>(null);

  useEffect(() => {
    if (!EmailAddress.isValid(email)) {
      return;
    }

    let abandoned = false;
    const settle = setTimeout(() => {
      checkBookingQuota
        .execute(email)
        .then((status) => {
          if (!abandoned) {
            setSettled({ email, status });
          }
        })
        .catch(() => {
          if (!abandoned) {
            setSettled(null);
          }
        });
    }, SETTLE_DELAY_IN_MS);

    return () => {
      abandoned = true;
      clearTimeout(settle);
    };
  }, [checkBookingQuota, email]);

  return settled !== null && settled.email === email ? settled.status : null;
}
