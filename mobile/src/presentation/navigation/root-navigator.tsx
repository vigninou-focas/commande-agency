import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { MyBookingsScreen } from '../screens/my-bookings.screen';
import { SlotsScreen } from '../screens/slots.screen';
import { colors, typography } from '../theme';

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
          tabBarActiveTintColor: colors.accentStrong,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
          },
          tabBarLabelStyle: {
            fontSize: typography.overline.fontSize,
            fontWeight: typography.overline.fontWeight,
            letterSpacing: 0.4,
          },
        }}
      >
        <Tab.Screen
          component={SlotsScreen}
          name="Slots"
          options={{
            title: 'Réserver',
            tabBarAccessibilityLabel: 'Réserver un créneau',
            tabBarIcon: ({ color, size }) => (
              <Ionicons color={color} name="calendar-outline" size={size} />
            ),
          }}
        />
        <Tab.Screen
          component={MyBookingsScreen}
          name="MyBookings"
          options={{
            title: 'Mes réservations',
            tabBarAccessibilityLabel: 'Mes réservations',
            tabBarIcon: ({ color, size }) => (
              <Ionicons color={color} name="checkmark-done-outline" size={size} />
            ),
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
