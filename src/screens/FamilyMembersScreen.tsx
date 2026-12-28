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
  Paragraph,
  FAB,
  Searchbar,
  Chip,
  Avatar,
  Text,
  ActivityIndicator,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FamilyMember, FamilyMembersStackParamList } from '../models/types';
import { apiService } from '../services/ApiService';
import i18n from '../i18n/i18n';
import { useAuth } from '../auth/AuthContext';

type NavigationProp = NativeStackNavigationProp<FamilyMembersStackParamList, 'FamilyMembersList'>;

const FamilyMembersScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { can } = useAuth();
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [filteredMembers, setFilteredMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGender, setSelectedGender] = useState<string | null>(null);

  useEffect(() => {
    loadFamilyMembers();
  }, []);

  useEffect(() => {
    filterMembers();
  }, [members, searchQuery, selectedGender]);

  const loadFamilyMembers = async () => {
    try {
      setLoading(true);
      const response = await apiService.getFamilyMembers();
      setMembers(response);
    } catch (error) {
      console.error('Error loading family members:', error);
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
    await loadFamilyMembers();
    setRefreshing(false);
  };

  const filterMembers = () => {
    let filtered = members;

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(member =>
        `${member.firstName} ${member.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.lastName.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter by gender
    if (selectedGender) {
      filtered = filtered.filter(member => member.gender === selectedGender);
    }

    setFilteredMembers(filtered);
  };

  const handleMemberPress = (member: FamilyMember) => {
    navigation.navigate('FamilyMemberDetail', { memberId: member.id! });
  };

  const handleAddMember = () => {
    navigation.navigate('AddFamilyMember');
  };

  const renderMemberCard = ({ item }: { item: FamilyMember }) => (
    <Card style={styles.card} onPress={() => handleMemberPress(item)}>
      <Card.Content style={styles.cardContent}>
        <View style={styles.avatarContainer}>
          {item.photoUrl ? (
            <Avatar.Image size={60} source={{ uri: item.photoUrl }} />
          ) : (
            <Avatar.Text
              size={60}
              label={`${item.firstName.charAt(0)}${item.lastName.charAt(0)}`}
            />
          )}
        </View>
        <View style={styles.memberInfo}>
          <Text style={styles.memberName}>
            {item.firstName} {item.middleName ? item.middleName + ' ' : ''}{item.lastName}
          </Text>
          <View style={styles.memberDetails}>
            {item.dateOfBirth && (
              <Text style={styles.detailText}>
                Born: {new Date(item.dateOfBirth).toLocaleDateString()}
              </Text>
            )}
            {item.gender && (
              <Chip style={styles.genderChip} mode="outlined">
                {item.gender}
              </Chip>
            )}
            {item.isDeceased && (
              <Chip style={styles.statusChip} mode="outlined">
                {i18n.t('familyMembers.deceased')}
              </Chip>
            )}
          </View>
        </View>
      </Card.Content>
    </Card>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>{i18n.t('familyMembers.noMembers')}</Text>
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
      <Searchbar
        placeholder={i18n.t('familyMembers.searchMembers')}
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={styles.searchBar}
      />

      <View style={styles.filterContainer}>
        <Chip
          selected={selectedGender === null}
          onPress={() => setSelectedGender(null)}
          style={styles.filterChip}
        >
          All
        </Chip>
        <Chip
          selected={selectedGender === 'MALE'}
          onPress={() => setSelectedGender('MALE')}
          style={styles.filterChip}
        >
          {i18n.t('familyMembers.male')}
        </Chip>
        <Chip
          selected={selectedGender === 'FEMALE'}
          onPress={() => setSelectedGender('FEMALE')}
          style={styles.filterChip}
        >
          {i18n.t('familyMembers.female')}
        </Chip>
      </View>

      <FlatList
        data={filteredMembers}
        renderItem={renderMemberCard}
        keyExtractor={(item) => item.id!.toString()}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={filteredMembers?.length === 0 ? styles.emptyList : undefined}
      />

      {can('members:manage') || can('family:create-own') ? (
        <FAB
          icon="plus"
          onPress={handleAddMember}
          style={styles.fab}
        />
      ) : null}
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
  searchBar: {
    margin: 16,
    elevation: 2,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  filterChip: {
    marginRight: 8,
  },
  card: {
    marginHorizontal: 16,
    marginVertical: 4,
    elevation: 2,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    marginRight: 16,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 18,
    marginBottom: 4,
  },
  memberDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  detailText: {
    fontSize: 14,
    color: '#666',
    marginRight: 8,
  },
  genderChip: {
    marginRight: 8,
    height: 24,
  },
  statusChip: {
    height: 24,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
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

export default FamilyMembersScreen;