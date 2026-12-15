import { ActivityIndicator, Animated, Pressable, StyleSheet, Text } from 'react-native';
import { usePressScale } from '../hooks/use-press-scale';
import { colors, radii, shadows, spacing, typography } from '../theme';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  accessibilityHint?: string;
}

export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  busy = false,
  accessibilityHint,
}: PrimaryButtonProps) {
  const inactive = disabled || busy;
  const { scale, pressIn, pressOut } = usePressScale(0.97);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: inactive, busy }}
        disabled={inactive}
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        style={[styles.button, inactive ? styles.inactive : styles.active]}
      >
        {busy ? (
          <ActivityIndicator color={colors.surface} />
        ) : (
          <Text style={styles.label}>{label}</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: radii.pill,
    justifyContent: 'center',
    minHeight: 54,
    paddingHorizontal: spacing.lg,
  },
  active: {
    backgroundColor: colors.text,
    ...shadows.raised,
  },
  inactive: {
    backgroundColor: colors.disabled,
  },
  label: {
    color: colors.surface,
    fontSize: typography.label.fontSize,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
