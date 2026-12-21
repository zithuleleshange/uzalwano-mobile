import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Provider as PaperProvider } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

// Import screens
import FamilyMembersStack from './src/screens/FamilyMembersStack';
import FamilyTreeScreen from './src/screens/FamilyTreeScreen';
import RelationshipsScreen from './src/screens/RelationshipsScreen';
import EventsScreen from './src/screens/EventsScreen';
import ProfileScreen from './src/screens/ProfileScreen';

// Import theme and i18n
import { theme } from './src/theme/theme';
import i18n from './src/i18n/i18n';

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <PaperProvider theme={theme}>
      <NavigationContainer>
        <StatusBar style="auto" />
        <Tab.Navigator
          screenOptions={({ route }) => ({
            tabBarIcon: ({ focused, color, size }) => {
              let iconName: keyof typeof Ionicons.glyphMap = 'home';

              if (route.name === 'FamilyMembers') {
                iconName = focused ? 'people' : 'people-outline';
              } else if (route.name === 'FamilyTree') {
                iconName = focused ? 'git-branch' : 'git-branch-outline';
              } else if (route.name === 'Relationships') {
                iconName = focused ? 'link' : 'link-outline';
              } else if (route.name === 'Events') {
                iconName = focused ? 'calendar' : 'calendar-outline';
              } else if (route.name === 'Profile') {
                iconName = focused ? 'person' : 'person-outline';
              }

              return <Ionicons name={iconName} size={size} color={color} />;
            },
            tabBarActiveTintColor: theme.colors.primary,
            tabBarInactiveTintColor: 'gray',
            headerStyle: {
              backgroundColor: theme.colors.primary,
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          })}
        >
          <Tab.Screen
            name="FamilyMembers"
            component={FamilyMembersStack}
            options={{ title: i18n.t('navigation.familyMembers') }}
          />
          <Tab.Screen
            name="FamilyTree"
            component={FamilyTreeScreen}
            options={{ title: i18n.t('navigation.familyTree') }}
          />
          <Tab.Screen
            name="Relationships"
            component={RelationshipsScreen}
            options={{ title: i18n.t('navigation.relationships') }}
          />
          <Tab.Screen
            name="Events"
            component={EventsScreen}
            options={{ title: i18n.t('navigation.events') }}
          />
          <Tab.Screen
            name="Profile"
            component={ProfileScreen}
            options={{ title: i18n.t('navigation.profile') }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </PaperProvider>
  );
}