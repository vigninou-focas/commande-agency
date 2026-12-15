import { StyleSheet, Text, View } from 'react-native';
import { Booking } from '../../domain/entities/booking';
import { formatDateTime, formatDay, formatTimeRange } from '../formatting';
import { colors, radii, spacing, typography } from '../theme';

export function BookingCard({ booking }: { booking: Booking }) {
  const period = booking.slot.period;

  return (
    <View style={styles.card}>
      <Text style={styles.day}>{formatDay(period.startsAt)}</Text>
      <Text style={styles.period}>{formatTimeRange(period.startsAt, period.endsAt)}</Text>
      <Text style={styles.footer}>Au nom de {booking.customer.name.value}</Text>
      <Text style={styles.footer}>Réservé le {formatDateTime(booking.placedAt)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: spacing.xs,
    padding: spacing.md,
  },
  day: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    textTransform: 'capitalize',
  },
  period: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    fontWeight: '600',
  },
  footer: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
  },
});
