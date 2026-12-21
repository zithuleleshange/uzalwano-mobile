import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { RouteProp, useRoute } from '@react-navigation/native';
import { FamilyMembersStackParamList } from '../models/types';

const FamilyMemberDetailScreen: React.FC = () => {
  const route = useRoute<RouteProp<FamilyMembersStackParamList, 'FamilyMemberDetail'>>();
  const { memberId } = route.params;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Family Member Details</Text>
      <Text>ID: {memberId}</Text>
      <Text style={styles.message}>Detail view is coming soon.</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
  },
  message: {
    marginTop: 8,
    color: '#666',
  },
});

export default FamilyMemberDetailScreen;
