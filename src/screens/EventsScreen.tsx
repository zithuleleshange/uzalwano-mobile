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
  Avatar,
  Button,
  Dialog,
  IconButton,
  Menu,
  Portal,
  TextInput,
} from 'react-native-paper';
import { FamilyEvent, FamilyMember } from '../models/types';
import { apiService } from '../services/ApiService';
import i18n from '../i18n/i18n';
import { useAuth } from '../auth/AuthContext';
import { isValidIsoDate } from '../utils/dateValidation';
import { confirmDestructiveAction, showMessage } from '../utils/alerts';

const eventTypes = [
  'BIRTH', 'DEATH', 'MARRIAGE', 'DIVORCE', 'GRADUATION',
  'CAREER_START', 'CAREER_END', 'MOVE', 'ILLNESS', 'RECOVERY', 'OTHER',
];

const EventsScreen: React.FC = () => {
  const { can } = useAuth();
  const [events, setEvents] = useState<FamilyEvent[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<FamilyEvent | null>(null);
  const [familyMemberId, setFamilyMemberId] = useState<number | null>(null);
  const [eventType, setEventType] = useState('OTHER');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [description, setDescription] = useState('');
  const [eventDetails, setEventDetails] = useState('');
  const [openMenu, setOpenMenu] = useState<'member' | 'type' | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [eventsResponse, membersResponse] = await Promise.all([
        apiService.getFamilyEvents(),
        apiService.getFamilyMembers(),
      ]);
      setEvents(eventsResponse);
      setMembers(membersResponse);
    } catch (error) {
      console.error('Error loading events:', error);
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

  const getEventTypeLabel = (type: string): string => {
    const labels: { [key: string]: string } = {
      BIRTH: i18n.t('events.birth'),
      DEATH: i18n.t('events.death'),
      MARRIAGE: i18n.t('events.marriage'),
      DIVORCE: i18n.t('events.divorce'),
      GRADUATION: i18n.t('events.graduation'),
      CAREER_START: i18n.t('events.careerStart'),
      CAREER_END: i18n.t('events.careerEnd'),
      MOVE: i18n.t('events.move'),
      ILLNESS: i18n.t('events.illness'),
      RECOVERY: i18n.t('events.recovery'),
      OTHER: i18n.t('events.other'),
    };
    return labels[type] || type;
  };

  const getEventTypeColor = (type: string): string => {
    const colors: { [key: string]: string } = {
      BIRTH: '#4CAF50',
      DEATH: '#F44336',
      MARRIAGE: '#FF9800',
      DIVORCE: '#9C27B0',
      GRADUATION: '#2196F3',
      CAREER_START: '#009688',
      CAREER_END: '#795548',
      MOVE: '#607D8B',
      ILLNESS: '#E91E63',
      RECOVERY: '#8BC34A',
      OTHER: '#9E9E9E',
    };
    return colors[type] || '#9E9E9E';
  };

  const getEventIcon = (type: string): string => {
    const icons: { [key: string]: string } = {
      BIRTH: 'baby-face-outline',
      DEATH: 'skull-crossbones-outline',
      MARRIAGE: 'ring',
      DIVORCE: 'heart-broken-outline',
      GRADUATION: 'school-outline',
      CAREER_START: 'briefcase-outline',
      CAREER_END: 'briefcase-off-outline',
      MOVE: 'home-move-outline',
      ILLNESS: 'medical-bag',
      RECOVERY: 'medical-bag',
      OTHER: 'calendar-outline',
    };
    return icons[type] || 'calendar-outline';
  };

  const openForm = (event?: FamilyEvent) => {
    setEditing(event ?? null);
    setFamilyMemberId(event?.familyMemberId ?? members[0]?.id ?? null);
    setEventType(event?.eventType ?? 'OTHER');
    setEventDate(event?.eventDate ?? '');
    setEventLocation(event?.eventLocation ?? '');
    setDescription(event?.description ?? '');
    setEventDetails(event?.eventDetails ?? '');
    setFormVisible(true);
  };

  const closeForm = () => {
    setFormVisible(false);
    setOpenMenu(null);
  };

  const saveEvent = async () => {
    if (familyMemberId === null) {
      showMessage(i18n.t('errors.error'), 'Select a family member for this event.');
      return;
    }
    if (!isValidIsoDate(eventDate)) {
      showMessage(i18n.t('errors.validationError'), 'Enter the event date using YYYY-MM-DD.');
      return;
    }

    const payload: Omit<FamilyEvent, 'id'> = {
      familyMemberId,
      eventType,
      ...(eventDate.trim() ? { eventDate: eventDate.trim() } : {}),
      ...(eventLocation.trim() ? { eventLocation: eventLocation.trim() } : {}),
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(eventDetails.trim() ? { eventDetails: eventDetails.trim() } : {}),
    };

    try {
      setSaving(true);
      if (editing?.id === undefined) {
        await apiService.createEvent(payload);
      } else {
        await apiService.updateEvent(editing.id, payload);
      }
      closeForm();
      await loadData();
    } catch (error) {
      console.error('Error saving family event:', error);
      showMessage(i18n.t('errors.error'), i18n.t('errors.networkError'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (event: FamilyEvent) => {
    if (event.id === undefined) return;
    confirmDestructiveAction(
      i18n.t('common.delete'),
      'Delete this family event?',
      i18n.t('common.delete'),
      i18n.t('common.cancel'),
      () => {
        setDeletingId(event.id!);
        void apiService.deleteEvent(event.id!)
          .then(loadData)
          .catch(error => {
            console.error('Error deleting family event:', error);
            showMessage(i18n.t('errors.error'), i18n.t('errors.networkError'));
          })
          .finally(() => setDeletingId(null));
      }
    );
  };

  const filteredEvents = selectedType
    ? events.filter(event => event.eventType === selectedType)
    : events;

  const sortedEvents = [...filteredEvents].sort((a, b) => {
    const dateA = a.eventDate ? Date.parse(a.eventDate) : Number.NaN;
    const dateB = b.eventDate ? Date.parse(b.eventDate) : Number.NaN;

    if (Number.isNaN(dateA)) return Number.isNaN(dateB) ? 0 : 1;
    if (Number.isNaN(dateB)) return -1;
    return dateB - dateA;
  });

  const eventTypes = [...new Set(events.map(event => event.eventType))];

  const renderEventCard = ({ item }: { item: FamilyEvent }) => (
    <Card style={styles.card}>
      <Card.Content>
        <View style={styles.eventHeader}>
          <View style={styles.eventTypeContainer}>
            <Avatar.Icon
              size={40}
              icon={getEventIcon(item.eventType)}
              style={[styles.eventIcon, { backgroundColor: getEventTypeColor(item.eventType) }]}
            />
            <View style={styles.eventTypeInfo}>
              <Title style={styles.eventTitle}>
                {getEventTypeLabel(item.eventType)}
              </Title>
              <Text style={styles.eventPerson}>
                {getMemberName(item.familyMemberId)}
              </Text>
            </View>
          </View>
          <Text style={styles.eventDate}>
            {item.eventDate ? new Date(item.eventDate).toLocaleDateString() : ''}
          </Text>
        </View>
        {can('events:manage') ? (
          <View style={styles.eventActions}>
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

        {item.description && (
          <Paragraph style={styles.eventDescription}>
            {item.description}
          </Paragraph>
        )}

        {(item.eventLocation || item.eventDetails) && (
          <View style={styles.eventDetails}>
            {item.eventLocation && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>📍 Location:</Text>
                <Text style={styles.detailValue}>{item.eventLocation}</Text>
              </View>
            )}
            {item.eventDetails && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>📝 Details:</Text>
                <Text style={styles.detailValue}>{item.eventDetails}</Text>
              </View>
            )}
          </View>
        )}
      </Card.Content>
    </Card>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>No events found</Text>
      <Text style={styles.emptySubtext}>
        Add family events to see them here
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
        <Title style={styles.title}>{i18n.t('events.title')}</Title>
        <Text style={styles.subtitle}>
          {events.length} events
        </Text>
      </View>

      <View style={styles.filterContainer}>
        <Chip
          selected={selectedType === null}
          onPress={() => setSelectedType(null)}
          style={styles.filterChip}
        >
          All
        </Chip>
        {eventTypes.map(type => (
          <Chip
            key={type}
            selected={selectedType === type}
            onPress={() => setSelectedType(selectedType === type ? null : type)}
            style={styles.filterChip}
          >
            {getEventTypeLabel(type)}
          </Chip>
        ))}
      </View>

      <FlatList
        data={sortedEvents}
        renderItem={renderEventCard}
        keyExtractor={(item) => item.id!.toString()}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={sortedEvents.length === 0 ? styles.emptyList : undefined}
      />

      <FAB
        icon="plus"
        onPress={() => openForm()}
        style={styles.fab}
        visible={can('events:manage')}
      />

      <Portal>
        <Dialog visible={formVisible} onDismiss={closeForm}>
          <Dialog.Title>{editing ? i18n.t('common.edit') : i18n.t('events.addEvent')}</Dialog.Title>
          <Dialog.ScrollArea style={styles.dialogScroll}>
            <ScrollView>
              <Text style={styles.formLabel}>{i18n.t('relationships.person')}</Text>
              <Menu
                visible={openMenu === 'member'}
                onDismiss={() => setOpenMenu(null)}
                anchor={
                  <Button mode="outlined" onPress={() => setOpenMenu('member')}>
                    {getMemberName(familyMemberId ?? 0)}
                  </Button>
                }
              >
                {members.map(member => (
                  <Menu.Item
                    key={member.id}
                    title={`${member.firstName} ${member.lastName}`}
                    onPress={() => {
                      setFamilyMemberId(member.id ?? null);
                      setOpenMenu(null);
                    }}
                  />
                ))}
              </Menu>

              <Text style={styles.formLabel}>{i18n.t('events.eventType')}</Text>
              <Menu
                visible={openMenu === 'type'}
                onDismiss={() => setOpenMenu(null)}
                anchor={
                  <Button mode="outlined" onPress={() => setOpenMenu('type')}>
                    {getEventTypeLabel(eventType)}
                  </Button>
                }
              >
                {eventTypes.map(type => (
                  <Menu.Item
                    key={type}
                    title={getEventTypeLabel(type)}
                    onPress={() => {
                      setEventType(type);
                      setOpenMenu(null);
                    }}
                  />
                ))}
              </Menu>

              <TextInput label="Event date (YYYY-MM-DD)" value={eventDate} onChangeText={setEventDate} mode="outlined" style={styles.formInput} />
              <TextInput label={i18n.t('events.eventLocation')} value={eventLocation} onChangeText={setEventLocation} mode="outlined" style={styles.formInput} />
              <TextInput label={i18n.t('events.description')} value={description} onChangeText={setDescription} mode="outlined" multiline style={styles.formInput} />
              <TextInput label="Details" value={eventDetails} onChangeText={setEventDetails} mode="outlined" multiline style={styles.formInput} />
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={closeForm}>{i18n.t('common.cancel')}</Button>
            <Button onPress={() => void saveEvent()} loading={saving} disabled={saving || members.length === 0}>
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
  filterContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
  },
  filterChip: {
    marginRight: 8,
    marginBottom: 4,
  },
  card: {
    marginHorizontal: 16,
    marginVertical: 4,
    elevation: 2,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  eventActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: -12,
    marginBottom: -8,
  },
  eventTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  eventIcon: {
    marginRight: 12,
  },
  eventTypeInfo: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 18,
    marginBottom: 2,
  },
  eventPerson: {
    fontSize: 14,
    color: '#666',
  },
  eventDate: {
    fontSize: 14,
    color: '#666',
    fontWeight: 'bold',
  },
  eventDescription: {
    fontSize: 16,
    marginBottom: 12,
    lineHeight: 22,
  },
  eventDetails: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    width: 100,
  },
  detailValue: {
    fontSize: 14,
    flex: 1,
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
});

export default EventsScreen;