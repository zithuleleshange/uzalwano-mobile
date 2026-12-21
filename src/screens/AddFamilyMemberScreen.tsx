import React, { useState } from 'react';
import { ScrollView, View, StyleSheet, Alert } from 'react-native';
import {
  TextInput,
  Button,
  RadioButton,
  Text,
  Switch,
  ActivityIndicator,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FamilyMember, FamilyMembersStackParamList } from '../models/types';
import { apiService } from '../services/ApiService';
import i18n from '../i18n/i18n';

type NavigationProp = NativeStackNavigationProp<FamilyMembersStackParamList, 'AddFamilyMember'>;

const AddFamilyMemberScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER' | ''>('');
  const [biography, setBiography] = useState('');
  const [isDeceased, setIsDeceased] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      Alert.alert(
        i18n.t('errors.error'),
        'First name and last name are required.'
      );
      return;
    }

    const newMember: Omit<FamilyMember, 'id'> = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      isDeceased,
      ...(middleName.trim() ? { middleName: middleName.trim() } : {}),
      ...(dateOfBirth.trim() ? { dateOfBirth: dateOfBirth.trim() } : {}),
      ...(gender ? { gender } : {}),
      ...(biography.trim() ? { biography: biography.trim() } : {}),
    };

    try {
      setSaving(true);
      await apiService.createFamilyMember(newMember);
      navigation.goBack();
    } catch (error) {
      console.error('Error creating family member:', error);
      Alert.alert(i18n.t('errors.error'), i18n.t('errors.networkError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>{i18n.t('familyMembers.addMember')}</Text>

      <TextInput
        label={i18n.t('familyMembers.firstName')}
        value={firstName}
        onChangeText={setFirstName}
        mode="outlined"
        style={styles.input}
      />
      <TextInput
        label={i18n.t('familyMembers.middleName')}
        value={middleName}
        onChangeText={setMiddleName}
        mode="outlined"
        style={styles.input}
      />
      <TextInput
        label={i18n.t('familyMembers.lastName')}
        value={lastName}
        onChangeText={setLastName}
        mode="outlined"
        style={styles.input}
      />
      <TextInput
        label={i18n.t('familyMembers.dateOfBirth')}
        value={dateOfBirth}
        onChangeText={setDateOfBirth}
        mode="outlined"
        placeholder="YYYY-MM-DD"
        style={styles.input}
      />

      <View style={styles.section}>
        <Text style={styles.label}>{i18n.t('familyMembers.gender')}</Text>
        <RadioButton.Group onValueChange={value => setGender(value as 'MALE' | 'FEMALE' | 'OTHER' | '')} value={gender}>
          <View style={styles.radioRow}>
            <RadioButton.Item label={i18n.t('familyMembers.male')} value="MALE" mode="android" />
            <RadioButton.Item label={i18n.t('familyMembers.female')} value="FEMALE" mode="android" />
            <RadioButton.Item label={i18n.t('familyMembers.other')} value="OTHER" mode="android" />
          </View>
        </RadioButton.Group>
      </View>

      <TextInput
        label={i18n.t('familyMembers.biography')}
        value={biography}
        onChangeText={setBiography}
        mode="outlined"
        multiline
        numberOfLines={4}
        style={styles.input}
      />

      <View style={styles.switchRow}>
        <Text>{i18n.t('familyMembers.deceased')}</Text>
        <Switch value={isDeceased} onValueChange={setIsDeceased} />
      </View>

      <Button
        mode="contained"
        onPress={handleSave}
        disabled={saving}
        style={styles.saveButton}
      >
        {i18n.t('common.save')}
      </Button>

      {saving && <ActivityIndicator animating size="large" style={styles.savingIndicator} />}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#fff',
  },
  heading: {
    fontSize: 22,
    marginBottom: 16,
    fontWeight: '600',
  },
  input: {
    marginBottom: 16,
  },
  section: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 8,
    fontSize: 16,
  },
  radioRow: {
    flexDirection: 'column',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 16,
  },
  saveButton: {
    marginTop: 8,
  },
  savingIndicator: {
    marginTop: 16,
  },
});

export default AddFamilyMemberScreen;
