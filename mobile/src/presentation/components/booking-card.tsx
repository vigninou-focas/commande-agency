import { StyleSheet, Text, View } from 'react-native';
import { Booking } from '../../domain/entities/booking';
import { formatDateTime, formatDay, formatTimeRange } from '../formatting';
import { colors, radii, shadows, spacing, typography } from '../theme';

export function BookingCard({ booking }: { booking: Booking }) {
  const period = booking.slot.period;

  return (
    <View style={styles.card}>
      <Text style={styles.day}>{formatDay(period.startsAt)}</Text>
      <Text style={styles.period}>{formatTimeRange(period.startsAt, period.endsAt)}</Text>

      <View style={styles.rule} />

      <Text style={styles.footer}>Au nom de {booking.customer.name.value}</Text>
      <Text style={styles.footer}>Réservé le {formatDateTime(booking.placedAt)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    gap: spacing.xs,
    padding: spacing.md + 2,
    ...shadows.card,
  },
  day: {
    color: colors.accentStrong,
    fontSize: typography.overline.fontSize,
    fontWeight: typography.overline.fontWeight,
    letterSpacing: typography.overline.letterSpacing,
    textTransform: 'uppercase',
  },
  period: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  rule: {
    backgroundColor: colors.border,
    height: 1,
    marginVertical: spacing.sm,
  },
  footer: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 19,
  },
});
