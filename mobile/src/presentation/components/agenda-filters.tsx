import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, shadows, spacing, typography } from '../theme';

export interface AgendaFilters {
  onlyAvailable: boolean;
  horizonInDays: number;
}

interface AgendaFiltersBarProps {
  value: AgendaFilters;
  onChange: (value: AgendaFilters) => void;
}

const HORIZONS = [7, 14];

/**
 * L'agenda complet représente plus d'une centaine de créneaux : sans filtre,
 * choisir une heure demande de faire défiler dix écrans.
 */
export function AgendaFiltersBar({ value, onChange }: AgendaFiltersBarProps) {
  return (
    <View style={styles.bar}>
      <View accessibilityRole="tablist" style={styles.group}>
        <Segment
          label="Tous"
          selected={!value.onlyAvailable}
          onPress={() => onChange({ ...value, onlyAvailable: false })}
        />
        <Segment
          label="Libres"
          selected={value.onlyAvailable}
          onPress={() => onChange({ ...value, onlyAvailable: true })}
        />
      </View>

      <View accessibilityRole="tablist" style={styles.group}>
        {HORIZONS.map((days) => (
          <Segment
            key={days}
            label={`${days} j`}
            selected={value.horizonInDays === days}
            onPress={() => onChange({ ...value, horizonInDays: days })}
          />
        ))}
      </View>
    </View>
  );
}

interface SegmentProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

function Segment({ label, selected, onPress }: SegmentProps) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.segment, selected && styles.segmentSelected]}
    >
      <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  group: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    flexDirection: 'row',
    padding: 3,
  },
  segment: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  // L'onglet retenu se détache par un fond plein, pas par une bordure de plus.
  segmentSelected: {
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  label: {
    color: colors.textMuted,
    fontSize: typography.overline.fontSize,
    fontWeight: typography.overline.fontWeight,
    letterSpacing: typography.overline.letterSpacing,
    textTransform: 'uppercase',
  },
  labelSelected: {
    color: colors.accentStrong,
  },
});
