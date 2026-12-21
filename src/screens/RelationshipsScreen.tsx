import React, { useState, useEffect } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  FAB,
  Chip,
  ActivityIndicator,
  Text,
} from 'react-native-paper';
import { FamilyRelationship, FamilyMember } from '../models/types';
import { apiService } from '../services/ApiService';
import i18n from '../i18n/i18n';

const RelationshipsScreen: React.FC = () => {
  const [relationships, setRelationships] = useState<FamilyRelationship[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [relationshipsResponse, membersResponse] = await Promise.all([
        apiService.getFamilyRelationships(),
        apiService.getFamilyMembers(),
      ]);
      setRelationships(relationshipsResponse);
      setMembers(membersResponse.data);
    } catch (error) {
      console.error('Error loading relationships:', error);
      Alert.alert(
        i18n.t('errors.error'),
        i18n.t('errors.networkError')
      );
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const getMemberName = (memberId: number): string => {
    const member = members.find(m => m.id === memberId);
    return member ? `${member.firstName} ${member.lastName}` : 'Unknown';
  };

  const getRelationshipTypeLabel = (type: string): string => {
    const labels: { [key: string]: string } = {
      PARENT: i18n.t('relationships.parent'),
      CHILD: i18n.t('relationships.child'),
      SPOUSE: i18n.t('relationships.spouse'),
      SIBLING: i18n.t('relationships.sibling'),
      GRANDPARENT: i18n.t('relationships.grandparent'),
      GRANDCHILD: i18n.t('relationships.grandchild'),
      AUNT: i18n.t('relationships.aunt'),
      UNCLE: i18n.t('relationships.uncle'),
      COUSIN: i18n.t('relationships.cousin'),
    };
    return labels[type] || type;
  };

  const renderRelationshipCard = ({ item }: { item: FamilyRelationship }) => (
    <Card style={styles.card}>
      <Card.Content>
        <View style={styles.relationshipHeader}>
          <Title style={styles.relationshipTitle}>
            {getRelationshipTypeLabel(item.relationshipType)}
          </Title>
          <Chip
            mode="outlined"
            style={[
              styles.validationChip,
              item.isValidated ? styles.validatedChip : styles.notValidatedChip
            ]}
          >
            {item.isValidated
              ? i18n.t('relationships.validated')
              : i18n.t('relationships.notValidated')
            }
          </Chip>
        </View>

        <View style={styles.peopleContainer}>
          <View style={styles.personBox}>
            <Text style={styles.personLabel}>{i18n.t('relationships.person')}</Text>
            <Text style={styles.personName}>
              {getMemberName(item.personId)}
            </Text>
          </View>

          <View style={styles.arrowContainer}>
            <Text style={styles.arrow}>↔</Text>
          </View>

          <View style={styles.personBox}>
            <Text style={styles.personLabel}>{i18n.t('relationships.relatedPerson')}</Text>
            <Text style={styles.personName}>
              {getMemberName(item.relatedPersonId)}
            </Text>
          </View>
        </View>

        {(item.startDate || item.endDate || item.notes) && (
          <View style={styles.detailsContainer}>
            {item.startDate && (
              <Paragraph style={styles.detailText}>
                Started: {new Date(item.startDate).toLocaleDateString()}
              </Paragraph>
            )}
            {item.endDate && (
              <Paragraph style={styles.detailText}>
                Ended: {new Date(item.endDate).toLocaleDateString()}
              </Paragraph>
            )}
            {item.notes && (
              <Paragraph style={styles.detailText}>
                Notes: {item.notes}
              </Paragraph>
            )}
          </View>
        )}
      </Card.Content>
    </Card>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>No relationships found</Text>
      <Text style={styles.emptySubtext}>
        Add family relationships to see them here
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>{i18n.t('common.loading')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Title style={styles.title}>{i18n.t('relationships.title')}</Title>
        <Text style={styles.subtitle}>
          {relationships.length} relationships
        </Text>
      </View>

      <FlatList
        data={relationships}
        renderItem={renderRelationshipCard}
        keyExtractor={(item) => item.id!.toString()}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={relationships.length === 0 ? styles.emptyList : undefined}
      />

      <FAB
        icon="plus"
        onPress={() => Alert.alert('Add Relationship', 'Relationship creation coming soon!')}
        style={styles.fab}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  header: {
    padding: 16,
    backgroundColor: '#fff',
    elevation: 2,
  },
  title: {
    fontSize: 24,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  card: {
    marginHorizontal: 16,
    marginVertical: 4,
    elevation: 2,
  },
  relationshipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  relationshipTitle: {
    fontSize: 18,
    flex: 1,
  },
  validationChip: {
    height: 28,
  },
  validatedChip: {
    backgroundColor: '#4CAF50',
  },
  notValidatedChip: {
    backgroundColor: '#FF9800',
  },
  peopleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  personBox: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  personLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  personName: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  arrowContainer: {
    paddingHorizontal: 16,
  },
  arrow: {
    fontSize: 24,
    color: '#666',
  },
  detailsContainer: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  emptyList: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});

export default RelationshipsScreen;