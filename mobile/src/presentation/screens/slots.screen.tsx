import { useCallback, useMemo, useState } from 'react';
import { Modal, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { Slot } from '../../domain/entities/slot';
import { DayHeading } from '../components/day-heading';
import { EmptyState, ErrorState, LoadingState } from '../components/screen-state';
import { SlotCard } from '../components/slot-card';
import { useAvailableSlots } from '../hooks/use-available-slots';
import { useSlotSections } from '../hooks/use-slot-sections';
import { colors, spacing, typography } from '../theme';
import { BookingFormScreen } from './booking-form.screen';

export function SlotsScreen() {
  const { slots, isLoading, isRefreshing, error, refresh, reload } = useAvailableSlots();
  const sections = useSlotSections(slots);
  const [selected, setSelected] = useState<Slot | null>(null);

  // L'instant de référence suit les données : un créneau devenu passé bascule au rafraîchissement.
  const now = useMemo(() => new Date(), [slots]);

  const closeForm = useCallback(() => setSelected(null), []);
  const resynchronize = useCallback(() => {
    void refresh();
  }, [refresh]);

  if (isLoading && slots.length === 0) {
    return (
      <View style={styles.centered}>
        <LoadingState label="Chargement des créneaux" />
      </View>
    );
  }

  if (error !== null && slots.length === 0) {
    return (
      <View style={styles.centered}>
        <ErrorState
          message={error}
          onRetry={() => {
            void reload();
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {error !== null && <ErrorState message={error} />}

      <SectionList
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={Separator}
        keyExtractor={(slot) => slot.id}
        ListEmptyComponent={<EmptyState message="Aucun créneau n'est ouvert pour le moment." />}
        ListHeaderComponent={
          <Text accessibilityRole="header" style={styles.title}>
            Créneaux à venir
          </Text>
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
        renderItem={({ item }) => <SlotCard now={now} onSelect={setSelected} slot={item} />}
        renderSectionHeader={({ section }) => <DayHeading title={section.title} />}
        sections={sections}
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
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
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
  list: {
    flexGrow: 1,
    padding: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    marginBottom: spacing.sm,
  },
  separator: {
    height: spacing.sm,
  },
});
