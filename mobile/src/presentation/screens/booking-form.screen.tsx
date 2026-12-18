import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Booking } from '../../domain/entities/booking';
import { Slot } from '../../domain/entities/slot';
import { FadeIn, ScaleIn } from '../components/fade-in';
import { PrimaryButton } from '../components/primary-button';
import { ErrorState } from '../components/screen-state';
import { TextField } from '../components/text-field';
import { formatDay, formatTimeRange } from '../formatting';
import { useBookSlot } from '../hooks/use-book-slot';
import { useBookingQuota } from '../hooks/use-booking-quota';
import { useRememberedEmail } from '../hooks/use-remembered-email';
import { colors, radii, shadows, spacing, typography } from '../theme';

const SLOT_ALREADY_BOOKED = 'SLOT_ALREADY_BOOKED';

interface BookingFormScreenProps {
  slot: Slot;
  onClose: () => void;
  onBooked: () => void;
  /** Le créneau a été pris entre l'affichage de la liste et l'envoi : l'appelant doit se resynchroniser. */
  onSlotTaken: () => void;
}

export function BookingFormScreen({ slot, onClose, onBooked, onSlotTaken }: BookingFormScreenProps) {
  const { isSubmitting, error, errorCode, submit } = useBookSlot();
  const { email, setEmail, remember } = useRememberedEmail();
  const [name, setName] = useState('');
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  const quota = useBookingQuota(email);
  const isQuotaReached = quota?.isReached === true;

  useEffect(() => {
    if (errorCode === SLOT_ALREADY_BOOKED) {
      onSlotTaken();
    }
  }, [errorCode, onSlotTaken]);

  const handleSubmit = async () => {
    const booking = await submit({
      slotId: slot.id,
      customerName: name,
      customerEmail: email,
    });

    if (booking !== null) {
      remember(booking.customer.email.value);
      setConfirmed(booking);
      onBooked();
    }
  };

  if (confirmed !== null) {
    return (
      <View style={styles.confirmationScreen}>
        <ScaleIn style={styles.confirmation}>
          <View style={styles.seal} />
          <Text style={styles.overline}>Confirmé</Text>
          <Text accessibilityRole="header" style={styles.title}>
            Réservation confirmée
          </Text>

          <View style={styles.rule} />

          <Text style={styles.confirmationDay}>
            {formatDay(confirmed.slot.period.startsAt)}
          </Text>
          <Text style={styles.confirmationPeriod}>
            {formatTimeRange(confirmed.slot.period.startsAt, confirmed.slot.period.endsAt)}
          </Text>
          <Text style={styles.summary}>
            Un récapitulatif a été enregistré au nom de {confirmed.customer.name.value}.
          </Text>
        </ScaleIn>

        <PrimaryButton label="Terminer" onPress={onClose} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <FadeIn style={styles.header}>
          <Text style={styles.overline}>Créneau choisi</Text>
          <Text accessibilityRole="header" style={styles.title}>
            Réserver
          </Text>

          <View style={styles.chosen}>
            <View style={styles.chosenRule} />
            <View style={styles.chosenText}>
              <Text style={styles.chosenDay}>{formatDay(slot.period.startsAt)}</Text>
              <Text style={styles.chosenPeriod}>
                {formatTimeRange(slot.period.startsAt, slot.period.endsAt)}
              </Text>
            </View>
          </View>
        </FadeIn>

        <TextField
          autoCapitalize="words"
          autoComplete="name"
          label="Nom complet"
          onChangeText={setName}
          placeholder="Camille Durand"
          textContentType="name"
          value={name}
        />

        <TextField
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          label="Adresse e-mail"
          onChangeText={setEmail}
          placeholder="camille.durand@example.com"
          textContentType="emailAddress"
          value={email}
        />

        {isQuotaReached && (
          <ErrorState
            message={`Cette adresse détient déjà ${quota.maximum} rendez-vous à venir, soit le maximum. Honorez-en un, ou annulez-le, avant d’en réserver un nouveau.`}
          />
        )}

        {error !== null && <ErrorState message={error} />}

        <PrimaryButton
          busy={isSubmitting}
          disabled={isQuotaReached}
          label="Confirmer la réservation"
          onPress={() => {
            void handleSubmit();
          }}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Annuler et fermer le formulaire"
          disabled={isSubmitting}
          onPress={onClose}
          style={({ pressed }) => [styles.cancel, pressed && styles.cancelPressed]}
        >
          <Text style={styles.cancelLabel}>Annuler</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    backgroundColor: colors.background,
    flexGrow: 1,
    gap: spacing.md,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  overline: {
    color: colors.accentStrong,
    fontSize: typography.overline.fontSize,
    fontWeight: typography.overline.fontWeight,
    letterSpacing: typography.overline.letterSpacing,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontFamily: typography.display.fontFamily,
    fontSize: typography.display.fontSize,
    letterSpacing: typography.display.letterSpacing,
  },
  chosen: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
    overflow: 'hidden',
    ...shadows.card,
  },
  chosenRule: {
    alignSelf: 'stretch',
    backgroundColor: colors.accent,
    width: 3,
  },
  chosenText: {
    gap: 2,
    paddingRight: spacing.md,
    paddingVertical: spacing.md,
  },
  chosenDay: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    textTransform: 'capitalize',
  },
  chosenPeriod: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  confirmationScreen: {
    backgroundColor: colors.background,
    flex: 1,
    gap: spacing.lg,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  confirmation: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    ...shadows.raised,
  },
  /** Pastille de couleur en guise de sceau : la confirmation se repère d'un coup d'œil. */
  seal: {
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    height: 10,
    marginBottom: spacing.sm,
    width: 10,
  },
  rule: {
    backgroundColor: colors.border,
    height: 1,
    marginVertical: spacing.md,
    width: 56,
  },
  confirmationDay: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  confirmationPeriod: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  summary: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 20,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  cancel: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  cancelPressed: {
    opacity: 0.5,
  },
  cancelLabel: {
    color: colors.textMuted,
    fontSize: typography.overline.fontSize,
    fontWeight: typography.overline.fontWeight,
    letterSpacing: typography.overline.letterSpacing,
    textTransform: 'uppercase',
  },
});
