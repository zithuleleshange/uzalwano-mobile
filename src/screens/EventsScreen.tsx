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
  Avatar,
} from 'react-native-paper';
import { FamilyEvent, FamilyMember } from '../models/types';
import { apiService } from '../services/ApiService';
import i18n from '../i18n/i18n';

const EventsScreen: React.FC = () => {
  const [events, setEvents] = useState<FamilyEvent[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(null);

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
        onPress={() => Alert.alert('Add Event', 'Event creation coming soon!')}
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
});

export default EventsScreen;