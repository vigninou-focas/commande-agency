import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Booking } from '../../domain/entities/booking';
import { Slot } from '../../domain/entities/slot';
import { PrimaryButton } from '../components/primary-button';
import { ErrorState } from '../components/screen-state';
import { TextField } from '../components/text-field';
import { formatDay, formatTimeRange } from '../formatting';
import { useBookSlot } from '../hooks/use-book-slot';
import { useRememberedEmail } from '../hooks/use-remembered-email';
import { colors, radii, spacing, typography } from '../theme';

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
      <View style={styles.container}>
        <View style={styles.confirmation}>
          <Text accessibilityRole="header" style={styles.title}>
            Réservation confirmée
          </Text>
          <Text style={styles.confirmationBody}>
            {formatDay(confirmed.slot.period.startsAt)}
          </Text>
          <Text style={styles.confirmationBody}>
            {formatTimeRange(confirmed.slot.period.startsAt, confirmed.slot.period.endsAt)}
          </Text>
          <Text style={styles.summary}>
            Un récapitulatif a été enregistré au nom de {confirmed.customer.name.value}.
          </Text>
        </View>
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
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>
            Réserver ce créneau
          </Text>
          <Text style={styles.subtitle}>{formatDay(slot.period.startsAt)}</Text>
          <Text style={styles.subtitle}>
            {formatTimeRange(slot.period.startsAt, slot.period.endsAt)}
          </Text>
        </View>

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

        {error !== null && <ErrorState message={error} />}

        <PrimaryButton
          busy={isSubmitting}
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
          style={styles.cancel}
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
    padding: spacing.md,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    color: colors.text,
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: typography.body.fontSize,
    textTransform: 'capitalize',
  },
  confirmation: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: spacing.xs,
    marginTop: spacing.lg,
    padding: spacing.md,
  },
  confirmationBody: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    textTransform: 'capitalize',
  },
  summary: {
    color: colors.success,
    fontSize: typography.caption.fontSize,
    marginTop: spacing.sm,
  },
  cancel: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  cancelLabel: {
    color: colors.textMuted,
    fontSize: typography.label.fontSize,
    fontWeight: typography.label.fontWeight,
  },
});
