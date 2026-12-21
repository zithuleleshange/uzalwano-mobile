import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import FamilyMembersScreen from './FamilyMembersScreen';
import AddFamilyMemberScreen from './AddFamilyMemberScreen';
import FamilyMemberDetailScreen from './FamilyMemberDetailScreen';
import { FamilyMembersStackParamList } from '../models/types';
import i18n from '../i18n/i18n';

const Stack = createNativeStackNavigator<FamilyMembersStackParamList>();

const FamilyMembersStack: React.FC = () => (
  <Stack.Navigator>
    <Stack.Screen
      name="FamilyMembersList"
      component={FamilyMembersScreen}
      options={{ title: i18n.t('familyMembers.title') }}
    />
    <Stack.Screen
      name="AddFamilyMember"
      component={AddFamilyMemberScreen}
      options={{ title: i18n.t('familyMembers.addMember') }}
    />
    <Stack.Screen
      name="FamilyMemberDetail"
      component={FamilyMemberDetailScreen}
      options={{ title: i18n.t('familyMembers.title') }}
    />
  </Stack.Navigator>
);

export default FamilyMembersStack;
