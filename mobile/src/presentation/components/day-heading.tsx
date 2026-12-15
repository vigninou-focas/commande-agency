import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../theme';

export function DayHeading({ title }: { title: string }) {
  return (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    backgroundColor: colors.background,
    paddingBottom: spacing.sm,
    paddingTop: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: typography.sectionTitle.fontSize,
    fontWeight: typography.sectionTitle.fontWeight,
    textTransform: 'capitalize',
  },
});
