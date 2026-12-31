import React, { useCallback, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ActivityIndicator, Button, Card, Paragraph, Text, Title } from 'react-native-paper';
import { FamilyMember, FamilyMembersStackParamList } from '../models/types';
import { apiService } from '../services/ApiService';
import { useAuth } from '../auth/AuthContext';
import i18n from '../i18n/i18n';
import { confirmDestructiveAction, showMessage } from '../utils/alerts';

type DetailRoute = RouteProp<FamilyMembersStackParamList, 'FamilyMemberDetail'>;
type Navigation = NativeStackNavigationProp<FamilyMembersStackParamList>;

const FamilyMemberDetailScreen: React.FC = () => {
  const { memberId } = useRoute<DetailRoute>().params;
  const navigation = useNavigation<Navigation>();
  const { can } = useAuth();
  const [member, setMember] = useState<FamilyMember | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const loadMember = useCallback(async () => {
    try {
      setLoading(true);
      setMember(await apiService.getFamilyMemberById(memberId));
    } catch (error) {
      console.error('Error loading family member details:', error);
      showMessage(i18n.t('errors.error'), i18n.t('errors.networkError'));
    } finally {
      setLoading(false);
    }
  }, [memberId]);

  useFocusEffect(useCallback(() => {
    void loadMember();
  }, [loadMember]));

  const handleDelete = () => {
    confirmDestructiveAction(
      i18n.t('common.delete'),
      `Delete ${member?.firstName ?? ''} ${member?.lastName ?? ''}?`,
      i18n.t('common.delete'),
      i18n.t('common.cancel'),
      () => {
        setDeleting(true);
        void apiService.deleteFamilyMember(memberId)
          .then(() => navigation.goBack())
          .catch(error => {
            console.error('Error deleting family member:', error);
            showMessage(i18n.t('errors.error'), i18n.t('errors.networkError'));
          })
          .finally(() => setDeleting(false));
      }
    );
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>{i18n.t('common.loading')}</Text>
      </View>
    );
  }

  if (!member) {
    return (
      <View style={styles.centered}>
        <Text>{i18n.t('errors.notFound')}</Text>
        <Button onPress={() => void loadMember()}>{i18n.t('common.retry')}</Button>
      </View>
    );
  }

  const fullName = [
    member.firstName,
    member.middleName,
    member.lastName,
  ].filter(Boolean).join(' ');

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Card style={styles.card}>
        {member.photoUrl ? (
          <Image source={{ uri: member.photoUrl }} style={styles.photo} />
        ) : null}
        <Card.Content>
          <Title style={styles.name}>{fullName}</Title>
          <Text style={styles.status}>
            {member.isDeceased || member.dateOfDeath
              ? i18n.t('familyMembers.deceased')
              : i18n.t('familyMembers.living')}
          </Text>
          {member.gender ? (
            <Detail label={i18n.t('familyMembers.gender')} value={member.gender} />
          ) : null}
          {member.identityNumber ? (
            <Detail
              label={i18n.t('familyMembers.identityNumber')}
              value={member.identityNumber}
            />
          ) : null}
          {member.dateOfBirth ? (
            <Detail
              label={i18n.t('familyMembers.dateOfBirth')}
              value={new Date(member.dateOfBirth).toLocaleDateString()}
            />
          ) : null}
          {member.birthCountry ? (
            <Detail
              label={i18n.t('familyMembers.birthCountry')}
              value={member.birthCountry}
            />
          ) : null}
          {member.birthTown ? (
            <Detail
              label={i18n.t('familyMembers.birthTown')}
              value={member.birthTown}
            />
          ) : null}
          {member.dateOfDeath ? (
            <Detail
              label={i18n.t('familyMembers.dateOfDeath')}
              value={new Date(member.dateOfDeath).toLocaleDateString()}
            />
          ) : null}
          {member.biography ? (
            <View style={styles.biography}>
              <Text style={styles.label}>{i18n.t('familyMembers.biography')}</Text>
              <Paragraph>{member.biography}</Paragraph>
            </View>
          ) : null}
        </Card.Content>
      </Card>

      {can('members:manage') || can('family:update-own') ? (
        <Button
          mode="contained"
          icon="pencil"
          onPress={() => navigation.navigate('EditFamilyMember', { memberId })}
          style={styles.action}
        >
          {i18n.t('common.edit')}
        </Button>
      ) : null}
      {can('members:manage') ? (
        <Button
          mode="outlined"
          icon="delete"
          onPress={handleDelete}
          disabled={deleting}
          textColor="#b00020"
          style={styles.action}
        >
          {deleting ? i18n.t('common.loading') : i18n.t('common.delete')}
        </Button>
      ) : null}
    </ScrollView>
  );
};

const Detail = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.detail}>
    <Text style={styles.label}>{label}</Text>
    <Text>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 10,
  },
  card: {
    marginBottom: 16,
  },
  photo: {
    width: '100%',
    height: 240,
    resizeMode: 'cover',
  },
  name: {
    fontSize: 24,
    marginBottom: 4,
  },
  status: {
    color: '#666',
    marginBottom: 12,
  },
  detail: {
    marginTop: 12,
  },
  label: {
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 4,
  },
  biography: {
    marginTop: 16,
  },
  action: {
    marginBottom: 10,
  },
});

export default FamilyMemberDetailScreen;
