import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { MyBookingsScreen } from '../screens/my-bookings.screen';
import { SlotsScreen } from '../screens/slots.screen';
import { colors } from '../theme';

export type RootTabParamList = {
  Slots: undefined;
  MyBookings: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

export function RootNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.textMuted,
        }}
      >
        <Tab.Screen
          component={SlotsScreen}
          name="Slots"
          options={{ title: 'Réserver', tabBarAccessibilityLabel: 'Réserver un créneau' }}
        />
        <Tab.Screen
          component={MyBookingsScreen}
          name="MyBookings"
          options={{ title: 'Mes réservations', tabBarAccessibilityLabel: 'Mes réservations' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
