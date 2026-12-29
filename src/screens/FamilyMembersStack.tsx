import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import FamilyMembersScreen from './FamilyMembersScreen';
import AddFamilyMemberScreen from './AddFamilyMemberScreen';
import FamilyMemberDetailScreen from './FamilyMemberDetailScreen';
import { FamilyMembersStackParamList } from '../models/types';
import i18n from '../i18n/i18n';
import { useAuth } from '../auth/AuthContext';

const Stack = createNativeStackNavigator<FamilyMembersStackParamList>();

const FamilyMembersStack: React.FC = () => (
  <FamilyMembersNavigator />
);

const FamilyMembersNavigator: React.FC = () => {
  const { can } = useAuth();

  return (
    <Stack.Navigator>
      <Stack.Screen
        name="FamilyMembersList"
        component={FamilyMembersScreen}
        options={{ title: i18n.t('familyMembers.title') }}
      />
      {can('members:manage') || can('family:create-own') ? (
        <Stack.Screen
          name="AddFamilyMember"
          component={AddFamilyMemberScreen}
          options={{ title: i18n.t('familyMembers.addMember') }}
        />
      ) : null}
      {can('members:manage') || can('family:update-own') ? (
        <Stack.Screen
          name="EditFamilyMember"
          component={AddFamilyMemberScreen}
          options={{ title: i18n.t('familyMembers.editMember') }}
        />
      ) : null}
      <Stack.Screen
        name="FamilyMemberDetail"
        component={FamilyMemberDetailScreen}
        options={{ title: i18n.t('familyMembers.title') }}
      />
    </Stack.Navigator>
  );
};

export default FamilyMembersStack;
