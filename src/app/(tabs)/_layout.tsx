import { colors } from '@/styles/global';
import Ionicons from "@react-native-vector-icons/ionicons";
import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.surface,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
      }}
      >
      <Tabs.Screen
        name='search'
        options={{
          title: 'Search',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name='search' size={size} color={focused ? colors.primary : colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen
        name='index'
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name='home' size={size} color={focused ? colors.primary : colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen
        name='add-meal'
        options={{
          title: 'Add Meal',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name='add-circle' size={size} color={focused ? colors.primary : colors.textSecondary} />
          ),
        }}
      />
      <Tabs.Screen
        name='meals'
        options={{
          title: 'All Meals',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name='list' size={size} color={focused ? colors.primary : colors.textSecondary} />
          ),
        }}
      />
    </Tabs>
  );
}
