import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../theme';

export function DayHeading({ title }: { title: string }) {
  return (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <View style={styles.rule} />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm + 2,
    paddingBottom: spacing.sm + 2,
    paddingTop: spacing.lg,
  },
  title: {
    color: colors.textMuted,
    fontSize: typography.sectionTitle.fontSize,
    fontWeight: typography.sectionTitle.fontWeight,
    letterSpacing: typography.sectionTitle.letterSpacing,
    textTransform: 'uppercase',
  },
  /** Trait de séparation qui court jusqu'au bord, à hauteur du libellé. */
  rule: {
    backgroundColor: colors.border,
    flex: 1,
    height: 1,
  },
});
