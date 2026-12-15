import { useCallback, useState } from 'react';
import { Modal, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Slot } from '../../domain/entities/slot';
import { AgendaFiltersBar, type AgendaFilters } from '../components/agenda-filters';
import { BrandBar } from '../components/brand-bar';
import { DayHeading } from '../components/day-heading';
import { FadeIn } from '../components/fade-in';
import { EmptyState, ErrorState, LoadingState } from '../components/screen-state';
import { SlotCard } from '../components/slot-card';
import { useAvailableSlots } from '../hooks/use-available-slots';
import { useNow } from '../hooks/use-now';
import { useSlotSections } from '../hooks/use-slot-sections';
import { colors, radii, spacing, typography } from '../theme';
import { BookingFormScreen } from './booking-form.screen';

export function SlotsScreen() {
  const [filters, setFilters] = useState<AgendaFilters>({
    onlyAvailable: false,
    horizonInDays: 7,
  });
  const { slots, isLoading, isRefreshing, error, refresh, reload } = useAvailableSlots(filters);
  const sections = useSlotSections(slots);
  const [selected, setSelected] = useState<Slot | null>(null);
  const now = useNow();

  const closeForm = useCallback(() => setSelected(null), []);
  const resynchronize = useCallback(() => {
    void refresh();
  }, [refresh]);

  if (isLoading && slots.length === 0) {
    return (
      <SafeAreaView edges={['top']} style={styles.centered}>
        <LoadingState label="Chargement des créneaux" />
      </SafeAreaView>
    );
  }

  if (error !== null && slots.length === 0) {
    return (
      <SafeAreaView edges={['top']} style={styles.centered}>
        <ErrorState
          message={error}
          onRetry={() => {
            void reload();
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <BrandBar />

      {error !== null && (
        <View style={styles.banner}>
          <ErrorState message={error} />
        </View>
      )}

      <SectionList
        contentContainerStyle={styles.list}
        keyExtractor={(slot) => slot.id}
        ListEmptyComponent={
          <EmptyState
            message={
              filters.onlyAvailable
                ? "Aucun créneau libre sur cette période. Élargissez l'horizon ou revenez plus tard."
                : "Aucun créneau n'est ouvert pour le moment."
            }
          />
        }
        ListHeaderComponent={
          <FadeIn style={styles.header}>
            <Text style={styles.overline}>Réservation</Text>
            <Text accessibilityRole="header" style={styles.title}>
              Créneaux à venir
            </Text>
            <Text style={styles.lead}>Choisissez l'heure qui vous convient.</Text>
            <AgendaFiltersBar onChange={setFilters} value={filters} />
          </FadeIn>
        }
        refreshControl={
          <RefreshControl
            onRefresh={() => {
              void refresh();
            }}
            refreshing={isRefreshing}
            tintColor={colors.accent}
          />
        }
        renderItem={({ item, index }) => (
          <FadeIn index={index} style={styles.row}>
            <SlotCard now={now} onSelect={setSelected} slot={item} />
          </FadeIn>
        )}
        renderSectionHeader={({ section }) => <DayHeading title={section.title} />}
        sections={sections}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
      />

      <Modal
        animationType="slide"
        onRequestClose={closeForm}
        presentationStyle="pageSheet"
        visible={selected !== null}
      >
        {selected !== null && (
          <BookingFormScreen
            onBooked={resynchronize}
            onClose={closeForm}
            onSlotTaken={resynchronize}
            slot={selected}
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
    flex: 1,
  },
  centered: {
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: 'center',
    padding: spacing.md,
  },
  banner: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  list: {
    flexGrow: 1,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  header: {
    gap: spacing.sm,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xs,
  },
  overline: {
    color: colors.accentStrong,
    fontSize: typography.overline.fontSize,
    fontWeight: typography.overline.fontWeight,
    letterSpacing: typography.overline.letterSpacing,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontFamily: typography.display.fontFamily,
    fontSize: typography.display.fontSize,
    letterSpacing: typography.display.letterSpacing,
  },
  lead: {
    color: colors.textMuted,
    fontSize: typography.body.fontSize,
    lineHeight: 23,
  },
  row: {
    marginBottom: spacing.sm + 2,
    borderRadius: radii.md,
  },
});
