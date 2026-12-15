import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Slot } from '../../domain/entities/slot';
import { formatTime, formatTimeRange } from '../formatting';
import { usePressScale } from '../hooks/use-press-scale';
import { colors, radii, shadows, spacing, typography } from '../theme';

interface SlotCardProps {
  slot: Slot;
  now: Date;
  onSelect: (slot: Slot) => void;
}

export function SlotCard({ slot, now, onSelect }: SlotCardProps) {
  const bookable = slot.isBookable(now);
  // Le badge reste court pour tenir dans la carte ; le lecteur d'écran, lui,
  // entend le mot complet.
  const statusLabel = bookable ? 'Libre' : 'Pris';
  const spokenStatus = bookable ? 'disponible' : 'indisponible';
  const period = formatTimeRange(slot.period.startsAt, slot.period.endsAt);
  const { scale, pressIn, pressOut } = usePressScale();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Créneau de ${formatTime(slot.period.startsAt)} à ${formatTime(
          slot.period.endsAt,
        )}, ${spokenStatus}`}
        accessibilityHint={bookable ? 'Ouvre le formulaire de réservation' : undefined}
        accessibilityState={{ disabled: !bookable }}
        disabled={!bookable}
        onPress={() => onSelect(slot)}
        onPressIn={pressIn}
        onPressOut={pressOut}
        style={[styles.card, bookable ? styles.open : styles.closed]}
      >
        <View style={[styles.rule, !bookable && styles.ruleClosed]} />

        <View style={styles.details}>
          <Text style={[styles.period, !bookable && styles.periodClosed]}>{period}</Text>
          <Text style={styles.duration}>{slot.period.durationInMinutes} min</Text>
        </View>

        <View style={[styles.badge, bookable ? styles.badgeOpen : styles.badgeClosed]}>
          <Text style={[styles.badgeLabel, bookable ? styles.labelOpen : styles.labelClosed]}>
            {statusLabel}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 76,
    overflow: 'hidden',
    paddingRight: spacing.md,
  },
  open: {
    ...shadows.card,
  },
  closed: {
    backgroundColor: colors.surfaceMuted,
  },
  // Filet vertical en bord de carte : il signale l'état sans ajouter de texte.
  rule: {
    alignSelf: 'stretch',
    backgroundColor: colors.accent,
    width: 3,
  },
  ruleClosed: {
    backgroundColor: colors.borderStrong,
  },
  details: {
    flex: 1,
    gap: 2,
    paddingVertical: spacing.md,
  },
  period: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  periodClosed: {
    color: colors.textMuted,
  },
  duration: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
  },
  badge: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
  },
  badgeOpen: {
    backgroundColor: colors.accentSoft,
  },
  badgeClosed: {
    backgroundColor: colors.border,
  },
  badgeLabel: {
    fontSize: typography.overline.fontSize,
    fontWeight: typography.overline.fontWeight,
    letterSpacing: typography.overline.letterSpacing,
    textTransform: 'uppercase',
  },
  labelOpen: {
    color: colors.accentStrong,
  },
  labelClosed: {
    color: colors.textMuted,
  },
});
