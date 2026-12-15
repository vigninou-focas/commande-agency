import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../theme';

/**
 * Reprend l'en-tête de l'interface web : même nom, même serif, même filet.
 * Les deux applications doivent se reconnaître immédiatement.
 */
export function BrandBar() {
  return (
    <View style={styles.bar}>
      <Text style={styles.brand}>Salon Éclat</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    paddingBottom: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  brand: {
    color: colors.text,
    fontFamily: typography.display.fontFamily,
    fontSize: 21,
    letterSpacing: 0.3,
  },
});
