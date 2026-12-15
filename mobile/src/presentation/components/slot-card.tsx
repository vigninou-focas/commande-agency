import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Slot } from '../../domain/entities/slot';
import { formatTime, formatTimeRange } from '../formatting';
import { colors, radii, spacing, typography } from '../theme';

interface SlotCardProps {
  slot: Slot;
  now: Date;
  onSelect: (slot: Slot) => void;
}

export function SlotCard({ slot, now, onSelect }: SlotCardProps) {
  const bookable = slot.isBookable(now);
  const statusLabel = bookable ? 'Disponible' : 'Indisponible';
  const period = formatTimeRange(slot.period.startsAt, slot.period.endsAt);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Créneau de ${formatTime(slot.period.startsAt)} à ${formatTime(
        slot.period.endsAt,
      )}, ${statusLabel.toLowerCase()}`}
      accessibilityHint={bookable ? 'Ouvre le formulaire de réservation' : undefined}
      accessibilityState={{ disabled: !bookable }}
      disabled={!bookable}
      onPress={() => onSelect(slot)}
      style={({ pressed }) => [
        styles.card,
        !bookable && styles.unavailable,
        pressed && bookable && styles.pressed,
      ]}
    >
      <View style={styles.details}>
        <Text style={styles.period}>{period}</Text>
        <Text style={styles.duration}>{slot.period.durationInMinutes} min</Text>
      </View>
      <View style={[styles.badge, bookable ? styles.badgeAvailable : styles.badgeTaken]}>
        <Text style={[styles.badgeLabel, bookable ? styles.labelAvailable : styles.labelTaken]}>
          {statusLabel}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 64,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  unavailable: {
    backgroundColor: colors.background,
  },
  pressed: {
    borderColor: colors.accent,
  },
  details: {
    gap: spacing.xs,
  },
  period: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    fontWeight: '600',
  },
  duration: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
  },
  badge: {
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  badgeAvailable: {
    backgroundColor: colors.accentSoft,
  },
  badgeTaken: {
    backgroundColor: colors.border,
  },
  badgeLabel: {
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
  },
  labelAvailable: {
    color: colors.accent,
  },
  labelTaken: {
    color: colors.textMuted,
  },
});
