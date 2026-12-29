import React, { useState, useEffect } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  ScrollView,
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  FAB,
  Chip,
  ActivityIndicator,
  Text,
  Button,
  Dialog,
  IconButton,
  Menu,
  Portal,
  Switch,
  TextInput,
} from 'react-native-paper';
import { FamilyRelationship, FamilyMember } from '../models/types';
import { apiService } from '../services/ApiService';
import i18n from '../i18n/i18n';
import { useAuth } from '../auth/AuthContext';
import { isValidIsoDate } from '../utils/dateValidation';
import { confirmDestructiveAction, showMessage } from '../utils/alerts';

const relationshipTypes = [
  'PARENT', 'CHILD', 'SPOUSE', 'SIBLING', 'GRANDPARENT',
  'GRANDCHILD', 'AUNT', 'UNCLE', 'COUSIN',
];

const RelationshipsScreen: React.FC = () => {
  const { can } = useAuth();
  const [relationships, setRelationships] = useState<FamilyRelationship[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<FamilyRelationship | null>(null);
  const [personId, setPersonId] = useState<number | null>(null);
  const [relatedPersonId, setRelatedPersonId] = useState<number | null>(null);
  const [relationshipType, setRelationshipType] = useState('PARENT');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isValidated, setIsValidated] = useState(false);
  const [openMenu, setOpenMenu] = useState<'person' | 'related' | 'type' | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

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
      setMembers(membersResponse);
    } catch (error) {
      console.error('Error loading relationships:', error);
      showMessage(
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

  const openForm = (relationship?: FamilyRelationship) => {
    setEditing(relationship ?? null);
    setPersonId(relationship?.personId ?? members[0]?.id ?? null);
    setRelatedPersonId(
      relationship?.relatedPersonId
      ?? members.find(member => member.id !== members[0]?.id)?.id
      ?? null
    );
    setRelationshipType(relationship?.relationshipType ?? 'PARENT');
    setStartDate(relationship?.startDate ?? '');
    setEndDate(relationship?.endDate ?? '');
    setNotes(relationship?.notes ?? '');
    setIsValidated(relationship?.isValidated ?? false);
    setFormVisible(true);
  };

  const closeForm = () => {
    setFormVisible(false);
    setOpenMenu(null);
  };

  const saveRelationship = async () => {
    if (personId === null || relatedPersonId === null || personId === relatedPersonId) {
      showMessage(i18n.t('errors.error'), 'Select two different family members.');
      return;
    }
    if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
      showMessage(i18n.t('errors.validationError'), 'Enter dates using YYYY-MM-DD.');
      return;
    }

    const payload: Omit<FamilyRelationship, 'id'> = {
      personId,
      relatedPersonId,
      relationshipType,
      isValidated,
      ...(startDate.trim() ? { startDate: startDate.trim() } : {}),
      ...(endDate.trim() ? { endDate: endDate.trim() } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };

    try {
      setSaving(true);
      if (editing?.id === undefined) {
        await apiService.createRelationship(payload);
      } else {
        await apiService.updateRelationship(editing.id, payload);
      }
      closeForm();
      await loadData();
    } catch (error) {
      console.error('Error saving family relationship:', error);
      showMessage(i18n.t('errors.error'), i18n.t('errors.networkError'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (relationship: FamilyRelationship) => {
    if (relationship.id === undefined) return;
    confirmDestructiveAction(
      i18n.t('common.delete'),
      'Delete this relationship?',
      i18n.t('common.delete'),
      i18n.t('common.cancel'),
      () => {
        setDeletingId(relationship.id!);
        void apiService.deleteRelationship(relationship.id!)
          .then(loadData)
          .catch(error => {
            console.error('Error deleting family relationship:', error);
            showMessage(i18n.t('errors.error'), i18n.t('errors.networkError'));
          })
          .finally(() => setDeletingId(null));
      }
    );
  };

  const renderRelationshipCard = ({ item }: { item: FamilyRelationship }) => (
    <Card style={styles.card}>
      <Card.Content>
        <View style={styles.relationshipHeader}>
          <Title style={styles.relationshipTitle}>{getRelationshipTypeLabel(item.relationshipType)}</Title>
          {can('members:manage') ? (
            <View style={styles.actions}>
              <IconButton
                icon="pencil"
                size={18}
                onPress={() => openForm(item)}
                accessibilityLabel={i18n.t('common.edit')}
              />
              <IconButton
                icon="delete"
                size={18}
                disabled={deletingId === item.id}
                onPress={() => confirmDelete(item)}
                accessibilityLabel={i18n.t('common.delete')}
              />
            </View>
          ) : null}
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
        onPress={() => openForm()}
        style={styles.fab}
        visible={can('members:manage')}
      />

      <Portal>
        <Dialog visible={formVisible} onDismiss={closeForm}>
          <Dialog.Title>
            {editing ? i18n.t('common.edit') : i18n.t('relationships.addRelationship')}
          </Dialog.Title>
          <Dialog.ScrollArea style={styles.dialogScroll}>
            <ScrollView>
              <Text style={styles.formLabel}>{i18n.t('relationships.person')}</Text>
              <Menu
                visible={openMenu === 'person'}
                onDismiss={() => setOpenMenu(null)}
                anchor={
                  <Button mode="outlined" onPress={() => setOpenMenu('person')}>
                    {getMemberName(personId ?? 0)}
                  </Button>
                }
              >
                {members.map(member => (
                  <Menu.Item
                    key={member.id}
                    title={`${member.firstName} ${member.lastName}`}
                    onPress={() => {
                      setPersonId(member.id ?? null);
                      setOpenMenu(null);
                    }}
                  />
                ))}
              </Menu>

              <Text style={styles.formLabel}>{i18n.t('relationships.relatedPerson')}</Text>
              <Menu
                visible={openMenu === 'related'}
                onDismiss={() => setOpenMenu(null)}
                anchor={
                  <Button mode="outlined" onPress={() => setOpenMenu('related')}>
                    {getMemberName(relatedPersonId ?? 0)}
                  </Button>
                }
              >
                {members.map(member => (
                  <Menu.Item
                    key={member.id}
                    title={`${member.firstName} ${member.lastName}`}
                    onPress={() => {
                      setRelatedPersonId(member.id ?? null);
                      setOpenMenu(null);
                    }}
                  />
                ))}
              </Menu>

              <Text style={styles.formLabel}>{i18n.t('relationships.relationshipType')}</Text>
              <Menu
                visible={openMenu === 'type'}
                onDismiss={() => setOpenMenu(null)}
                anchor={
                  <Button mode="outlined" onPress={() => setOpenMenu('type')}>
                    {getRelationshipTypeLabel(relationshipType)}
                  </Button>
                }
              >
                {relationshipTypes.map(type => (
                  <Menu.Item
                    key={type}
                    title={getRelationshipTypeLabel(type)}
                    onPress={() => {
                      setRelationshipType(type);
                      setOpenMenu(null);
                    }}
                  />
                ))}
              </Menu>

              <TextInput label="Start date (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} mode="outlined" style={styles.formInput} />
              <TextInput label="End date (YYYY-MM-DD)" value={endDate} onChangeText={setEndDate} mode="outlined" style={styles.formInput} />
              <TextInput label="Notes" value={notes} onChangeText={setNotes} mode="outlined" multiline style={styles.formInput} />
              <View style={styles.validationRow}>
                <Text>{i18n.t('relationships.validated')}</Text>
                <Switch value={isValidated} onValueChange={setIsValidated} />
              </View>
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={closeForm}>{i18n.t('common.cancel')}</Button>
            <Button onPress={() => void saveRelationship()} loading={saving} disabled={saving || members.length < 2}>
              {i18n.t('common.save')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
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
    alignItems: 'center',
    marginBottom: 12,
  },
  relationshipTitle: {
    fontSize: 18,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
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
  dialogScroll: {
    maxHeight: 520,
  },
  formLabel: {
    marginTop: 12,
    marginBottom: 6,
  },
  formInput: {
    marginTop: 12,
  },
  validationRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

export default RelationshipsScreen;