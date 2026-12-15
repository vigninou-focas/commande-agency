import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookingCard } from '../components/booking-card';
import { BrandBar } from '../components/brand-bar';
import { FadeIn } from '../components/fade-in';
import { PrimaryButton } from '../components/primary-button';
import { EmptyState, ErrorState, LoadingState } from '../components/screen-state';
import { TextField } from '../components/text-field';
import { useCustomerBookings } from '../hooks/use-customer-bookings';
import { useRememberedEmail } from '../hooks/use-remembered-email';
import { colors, spacing, typography } from '../theme';

export function MyBookingsScreen() {
  const { email, setEmail, remember } = useRememberedEmail();
  const { bookings, isLoading, error, search } = useCustomerBookings();

  const handleSearch = async () => {
    if (await search(email)) {
      remember(email.trim().toLowerCase());
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <BrandBar />

      <FadeIn style={styles.form}>
        <View style={styles.header}>
          <Text style={styles.overline}>Suivi</Text>
          <Text accessibilityRole="header" style={styles.title}>
            Mes réservations
          </Text>
          <Text style={styles.lead}>
            Retrouvez vos rendez-vous à partir de l'adresse utilisée pour réserver.
          </Text>
        </View>

        <TextField
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          label="Adresse e-mail"
          onChangeText={setEmail}
          onSubmitEditing={() => {
            void handleSearch();
          }}
          placeholder="camille.durand@example.com"
          returnKeyType="search"
          textContentType="emailAddress"
          value={email}
        />

        <PrimaryButton
          busy={isLoading}
          label="Afficher mes réservations"
          onPress={() => {
            void handleSearch();
          }}
        />
      </FadeIn>

      {error !== null && (
        <View style={styles.banner}>
          <ErrorState message={error} />
        </View>
      )}

      {isLoading && <LoadingState label="Recherche de vos réservations" />}

      {!isLoading && error === null && bookings !== null && (
        <FlatList
          contentContainerStyle={styles.list}
          data={bookings}
          keyExtractor={(booking) => booking.id}
          ListEmptyComponent={
            <EmptyState message="Aucune réservation n'est associée à cette adresse." />
          }
          renderItem={({ item, index }) => (
            <FadeIn index={index} style={styles.row}>
              <BookingCard booking={item} />
            </FadeIn>
          )}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
    flex: 1,
  },
  form: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  header: {
    gap: spacing.xs,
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
  banner: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  list: {
    flexGrow: 1,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  row: {
    marginBottom: spacing.sm + 2,
  },
});
