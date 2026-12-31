import React, { useEffect, useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import {
  TextInput,
  Button,
  RadioButton,
  Text,
  Switch,
  ActivityIndicator,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FamilyMember, FamilyMembersStackParamList } from '../models/types';
import { apiService } from '../services/ApiService';
import i18n from '../i18n/i18n';
import { isValidIsoDate } from '../utils/dateValidation';
import { showMessage } from '../utils/alerts';

type NavigationProp = NativeStackNavigationProp<FamilyMembersStackParamList>;

const AddFamilyMemberScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp<
    FamilyMembersStackParamList,
    'AddFamilyMember' | 'EditFamilyMember'
  >>();
  const memberId = route.name === 'EditFamilyMember' ? route.params?.memberId : undefined;
  const isEditing = memberId !== undefined;
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [identityNumber, setIdentityNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [birthCountry, setBirthCountry] = useState('');
  const [birthTown, setBirthTown] = useState('');
  const [dateOfDeath, setDateOfDeath] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER' | ''>('');
  const [biography, setBiography] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [isDeceased, setIsDeceased] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEditing);

  useEffect(() => {
    if (memberId === undefined) return;

    let active = true;
    apiService.getFamilyMemberById(memberId)
      .then(member => {
        if (!active) return;
        setFirstName(member.firstName);
        setMiddleName(member.middleName ?? '');
        setLastName(member.lastName);
        setIdentityNumber(member.identityNumber ?? '');
        setDateOfBirth(member.dateOfBirth ?? '');
        setBirthCountry(member.birthCountry ?? '');
        setBirthTown(member.birthTown ?? '');
        setDateOfDeath(member.dateOfDeath ?? '');
        setGender(member.gender ?? '');
        setBiography(member.biography ?? '');
        setPhotoUrl(member.photoUrl ?? '');
        setIsDeceased(Boolean(member.isDeceased || member.dateOfDeath));
      })
      .catch(error => {
        console.error('Error loading family member for editing:', error);
        showMessage(i18n.t('errors.error'), i18n.t('errors.networkError'));
        navigation.goBack();
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [memberId, navigation]);

  const handleSave = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      showMessage(
        i18n.t('errors.error'),
        'First name and last name are required.'
      );
      return;
    }
    if (!isValidIsoDate(dateOfBirth) || !isValidIsoDate(dateOfDeath)) {
      showMessage(i18n.t('errors.validationError'), 'Enter dates using YYYY-MM-DD.');
      return;
    }

    const member: Omit<FamilyMember, 'id'> = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      isDeceased: isDeceased || Boolean(dateOfDeath.trim()),
      ...(middleName.trim() ? { middleName: middleName.trim() } : {}),
      ...(identityNumber.trim() ? { identityNumber: identityNumber.trim() } : {}),
      ...(dateOfBirth.trim() ? { dateOfBirth: dateOfBirth.trim() } : {}),
      ...(birthCountry.trim() ? { birthCountry: birthCountry.trim() } : {}),
      ...(birthTown.trim() ? { birthTown: birthTown.trim() } : {}),
      ...(dateOfDeath.trim() ? { dateOfDeath: dateOfDeath.trim() } : {}),
      ...(gender ? { gender } : {}),
      ...(biography.trim() ? { biography: biography.trim() } : {}),
      ...(photoUrl.trim() ? { photoUrl: photoUrl.trim() } : {}),
    };

    try {
      setSaving(true);
      if (memberId === undefined) {
        await apiService.createFamilyMember(member);
      } else {
        await apiService.updateFamilyMember(memberId, member);
      }
      navigation.goBack();
    } catch (error) {
      console.error(`Error ${isEditing ? 'updating' : 'creating'} family member:`, error);
      showMessage(i18n.t('errors.error'), i18n.t('errors.networkError'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>{i18n.t('common.loading')}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>
        {i18n.t(isEditing ? 'familyMembers.editMember' : 'familyMembers.addMember')}
      </Text>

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
        label={i18n.t('familyMembers.identityNumber')}
        value={identityNumber}
        onChangeText={setIdentityNumber}
        mode="outlined"
        autoCapitalize="characters"
        maxLength={64}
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
      <TextInput
        label={i18n.t('familyMembers.birthCountry')}
        value={birthCountry}
        onChangeText={setBirthCountry}
        mode="outlined"
        autoCapitalize="words"
        style={styles.input}
      />
      <TextInput
        label={i18n.t('familyMembers.birthTown')}
        value={birthTown}
        onChangeText={setBirthTown}
        mode="outlined"
        autoCapitalize="words"
        style={styles.input}
      />
      <TextInput
        label={i18n.t('familyMembers.dateOfDeath')}
        value={dateOfDeath}
        onChangeText={value => {
          setDateOfDeath(value);
          if (value.trim()) setIsDeceased(true);
        }}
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
      <TextInput
        label="Photo URL"
        value={photoUrl}
        onChangeText={setPhotoUrl}
        mode="outlined"
        autoCapitalize="none"
        keyboardType="url"
        style={styles.input}
      />

      <View style={styles.switchRow}>
        <Text>{i18n.t(isDeceased ? 'familyMembers.deceased' : 'familyMembers.living')}</Text>
        <Switch
          value={isDeceased}
          onValueChange={value => {
            setIsDeceased(value);
            if (!value) setDateOfDeath('');
          }}
        />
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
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
