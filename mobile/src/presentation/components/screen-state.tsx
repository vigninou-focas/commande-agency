import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { FadeIn } from './fade-in';
import { colors, radii, spacing, typography } from '../theme';

export function LoadingState({ label }: { label: string }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} style={styles.block}>
      <ActivityIndicator color={colors.accent} />
      <Text style={styles.message}>{label}</Text>
    </View>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <FadeIn>
      <View style={styles.block}>
        <View style={styles.rule} />
        <Text style={styles.message}>{message}</Text>
      </View>
    </FadeIn>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <FadeIn>
      <View accessibilityRole="alert" style={styles.error}>
        <Text style={styles.errorMessage}>{message}</Text>
        {onRetry !== undefined && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Réessayer"
            onPress={onRetry}
            style={({ pressed }) => [styles.retry, pressed && styles.retryPressed]}
          >
            <Text style={styles.retryLabel}>Réessayer</Text>
          </Pressable>
        )}
      </View>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  block: {
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xl,
  },
  /** Court trait au-dessus du message : il pose le vide plutôt que de le subir. */
  rule: {
    backgroundColor: colors.borderStrong,
    height: 1,
    width: 40,
  },
  message: {
    color: colors.textMuted,
    fontSize: typography.body.fontSize,
    lineHeight: 24,
    textAlign: 'center',
  },
  error: {
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
    borderLeftWidth: 3,
    borderRadius: radii.sm,
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  errorMessage: {
    color: colors.danger,
    fontSize: typography.caption.fontSize,
    lineHeight: 20,
    textAlign: 'center',
  },
  retry: {
    borderRadius: radii.pill,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: spacing.md,
  },
  retryPressed: {
    opacity: 0.6,
  },
  retryLabel: {
    color: colors.danger,
    fontSize: typography.overline.fontSize,
    fontWeight: typography.overline.fontWeight,
    letterSpacing: typography.overline.letterSpacing,
    textTransform: 'uppercase',
  },
});
