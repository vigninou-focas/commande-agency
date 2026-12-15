import { FlatList, StyleSheet, Text, View } from 'react-native';
import { BookingCard } from '../components/booking-card';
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
    <View style={styles.screen}>
      <View style={styles.form}>
        <Text accessibilityRole="header" style={styles.title}>
          Mes réservations
        </Text>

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
      </View>

      {error !== null && <ErrorState message={error} />}

      {isLoading && <LoadingState label="Recherche de vos réservations" />}

      {!isLoading && error === null && bookings !== null && (
        <FlatList
          contentContainerStyle={styles.list}
          data={bookings}
          ItemSeparatorComponent={Separator}
          keyExtractor={(booking) => booking.id}
          ListEmptyComponent={
            <EmptyState message="Aucune réservation n'est associée à cette adresse." />
          }
          renderItem={({ item }) => <BookingCard booking={item} />}
        />
      )}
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
  form: {
    gap: spacing.md,
    padding: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
  },
  list: {
    flexGrow: 1,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
  separator: {
    height: spacing.sm,
  },
});
