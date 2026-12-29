import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  Avatar,
  Button,
  Card,
  Dialog,
  Divider,
  List,
  Paragraph,
  Portal,
  Text,
  Title,
} from 'react-native-paper';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import i18n from '../i18n/i18n';
import { useAuth } from '../auth/AuthContext';
import { apiService } from '../services/ApiService';
import {
  createFamilyDataArchive,
  FamilyDataArchive,
  importFamilyDataArchive,
  parseFamilyDataArchive,
} from '../services/FamilyDataTransfer';
import { showMessage } from '../utils/alerts';
import { shareText } from '../utils/sharing';

const ProfileScreen: React.FC = () => {
  const { signOut, displayName, email, roles, can } = useAuth();
  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [transfer, setTransfer] = useState<'export' | 'import' | null>(null);
  const [pendingArchive, setPendingArchive] = useState<FamilyDataArchive | null>(null);

  useEffect(() => {
    let active = true;
    apiService.getFamilyMembers()
      .then(members => {
        if (active) setMemberCount(members.length);
      })
      .catch(error => {
        console.error('Error loading profile family-member count:', error);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    Alert.alert(
      i18n.t('profile.logout'),
      i18n.t('profile.logoutConfirm'),
      [
        { text: i18n.t('common.cancel'), style: 'cancel' },
        {
          text: i18n.t('profile.logout'),
          style: 'destructive',
          onPress: () => {
            void signOut().catch(error => {
              showMessage(
                i18n.t('errors.error'),
                error instanceof Error ? error.message : i18n.t('auth.signOutFailed')
              );
            });
          },
        },
      ]
    );
  };

  const handleContactSupport = async () => {
    const url = `mailto:support@uzalwano.com?subject=${encodeURIComponent('Uzalo Support Request')}`;
    try {
      if (await Linking.canOpenURL(url)) {
        await Linking.openURL(url);
      } else {
        showMessage(i18n.t('errors.error'), 'Unable to open an email client.');
      }
    } catch (error) {
      console.error('Error opening support email:', error);
      showMessage(i18n.t('errors.error'), 'Unable to open an email client.');
    }
  };

  const handleShareApp = async () => {
    try {
      await shareText(
        'Uzalwano',
        'Uzalwano helps families record and preserve their family history.'
      );
    } catch (error) {
      console.error('Error sharing app information:', error);
      showMessage(i18n.t('errors.error'), i18n.t('errors.networkError'));
    }
  };

  const handleExport = async () => {
    try {
      setTransfer('export');
      const archive = await createFamilyDataArchive();
      const contents = JSON.stringify(archive, null, 2);
      const filename = `uzalwano-family-data-${Date.now()}.json`;

      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }

      if (!FileSystem.cacheDirectory) {
        throw new Error('App cache directory is unavailable.');
      }
      const uri = `${FileSystem.cacheDirectory}${filename}`;
      await FileSystem.writeAsStringAsync(uri, contents);
      if (!(await Sharing.isAvailableAsync())) {
        throw new Error('File sharing is unavailable on this device.');
      }
      await Sharing.shareAsync(uri, {
        mimeType: 'application/json',
        dialogTitle: i18n.t('profile.exportData'),
      });
    } catch (error) {
      console.error('Error exporting family data:', error);
      showMessage(
        i18n.t('errors.error'),
        error instanceof Error ? error.message : i18n.t('errors.networkError')
      );
    } finally {
      setTransfer(null);
    }
  };

  const handleChooseImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/json'],
        copyToCacheDirectory: true,
        base64: false,
      });
      if (result.canceled) return;

      const asset = result.assets[0];
      if (!asset) throw new Error('No import file was selected.');
      const contents = Platform.OS === 'web'
        ? asset.file
          ? await asset.file.text()
          : await (await fetch(asset.uri)).text()
        : await FileSystem.readAsStringAsync(asset.uri);
      setPendingArchive(parseFamilyDataArchive(contents));
    } catch (error) {
      console.error('Error selecting family data import:', error);
      showMessage(
        i18n.t('errors.error'),
        error instanceof Error ? error.message : i18n.t('errors.validationError')
      );
    }
  };

  const confirmImport = async () => {
    if (!pendingArchive) return;
    const archive = pendingArchive;
    setPendingArchive(null);
    try {
      setTransfer('import');
      const result = await importFamilyDataArchive(archive);
      setMemberCount(current => current === null ? null : current + result.membersAdded);
      showMessage(
        i18n.t('common.success'),
        `Added ${result.membersAdded} members, ${result.relationshipsAdded} relationships, and ${result.eventsAdded} events.`
      );
    } catch (error) {
      console.error('Error importing family data:', error);
      showMessage(
        i18n.t('errors.error'),
        error instanceof Error
          ? error.message
          : 'Import stopped. Some records may already have been added; review your data before retrying.'
      );
    } finally {
      setTransfer(null);
    }
  };

  const handleLogoutRequest = () => {
    if (Platform.OS === 'web') {
      if (window.confirm(i18n.t('profile.logoutConfirm'))) {
        void signOut().catch(error => {
          showMessage(
            i18n.t('errors.error'),
            error instanceof Error ? error.message : i18n.t('auth.signOutFailed')
          );
        });
      }
      return;
    }
    handleLogout();
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.profileCard}>
        <Card.Content style={styles.profileContent}>
          <Avatar.Text
            size={80}
            label={(displayName?.[0] ?? 'U').toUpperCase()}
            style={styles.avatar}
          />
          <View style={styles.profileInfo}>
            <Title style={styles.userName}>{displayName ?? i18n.t('profile.user')}</Title>
            {email ? <Paragraph style={styles.userEmail}>{email}</Paragraph> : null}
            {roles.length > 0 ? (
              <Text style={styles.memberCount}>{roles.join(', ')}</Text>
            ) : null}
            {memberCount !== null ? (
              <Text style={styles.memberCount}>{memberCount} Family Members</Text>
            ) : null}
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.actionsCard}>
        <Card.Content>
          <Title style={styles.sectionTitle}>{i18n.t('profile.actions')}</Title>
          {can('family:read') ? (
            <>
              <List.Item
                title={i18n.t('profile.exportData')}
                description={i18n.t('profile.exportDataDesc')}
                left={props => <List.Icon {...props} icon="download" />}
                onPress={() => void handleExport()}
                disabled={transfer !== null}
              />
              {can('members:manage') && can('events:manage') ? (
                <>
                  <Divider />
                  <List.Item
                    title={i18n.t('profile.importData')}
                    description={i18n.t('profile.importDataDesc')}
                    left={props => <List.Icon {...props} icon="upload" />}
                    onPress={() => void handleChooseImport()}
                    disabled={transfer !== null}
                  />
                </>
              ) : null}
            </>
          ) : null}
          {transfer ? (
            <Text style={styles.transferStatus}>
              {transfer === 'export' ? 'Preparing export...' : 'Importing family data...'}
            </Text>
          ) : null}
        </Card.Content>
      </Card>

      <Card style={styles.supportCard}>
        <Card.Content>
          <Title style={styles.sectionTitle}>{i18n.t('profile.support')}</Title>
          <List.Item
            title={i18n.t('profile.contactSupport')}
            description={i18n.t('profile.contactSupportDesc')}
            left={props => <List.Icon {...props} icon="email-outline" />}
            onPress={() => void handleContactSupport()}
          />
        </Card.Content>
      </Card>

      <Card style={styles.appInfoCard}>
        <Card.Content>
          <Title style={styles.sectionTitle}>{i18n.t('profile.about')}</Title>
          <View style={styles.appInfo}>
            <Text style={styles.appName}>Uzalo Genealogy App</Text>
            <Text style={styles.appVersion}>Version 1.0.0</Text>
            <Text style={styles.appDescription}>
              A family genealogy application for managing and preserving family history.
            </Text>
          </View>
          <Button mode="outlined" onPress={() => void handleShareApp()}>
            {i18n.t('profile.shareApp')}
          </Button>
        </Card.Content>
      </Card>

      <View style={styles.logoutContainer}>
        <Button mode="contained" onPress={handleLogoutRequest} style={styles.logoutButton} buttonColor="#F44336">
          {i18n.t('profile.logout')}
        </Button>
      </View>

      <Portal>
        <Dialog visible={pendingArchive !== null} onDismiss={() => setPendingArchive(null)}>
          <Dialog.Title>{i18n.t('profile.importData')}</Dialog.Title>
          <Dialog.Content>
            <Paragraph>
              This adds records from the selected file. Matching people and duplicate
              relationships/events are skipped; existing records are not overwritten.
            </Paragraph>
            {pendingArchive ? (
              <Text style={styles.archiveSummary}>
                {pendingArchive.familyMembers.length} members · {pendingArchive.relationships.length} relationships · {pendingArchive.events.length} events
              </Text>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setPendingArchive(null)}>{i18n.t('common.cancel')}</Button>
            <Button onPress={() => void confirmImport()}>{i18n.t('profile.importData')}</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  profileCard: {
    margin: 16,
    elevation: 2,
  },
  profileContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    backgroundColor: '#1976D2',
  },
  profileInfo: {
    marginLeft: 16,
    flex: 1,
  },
  userName: {
    fontSize: 24,
  },
  userEmail: {
    fontSize: 16,
    color: '#666',
  },
  memberCount: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  actionsCard: {
    marginHorizontal: 16,
    marginBottom: 8,
    elevation: 2,
  },
  supportCard: {
    marginHorizontal: 16,
    marginBottom: 8,
    elevation: 2,
  },
  appInfoCard: {
    marginHorizontal: 16,
    marginBottom: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    marginBottom: 8,
  },
  appInfo: {
    alignItems: 'center',
    marginBottom: 16,
  },
  appName: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  appVersion: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  appDescription: {
    fontSize: 14,
    textAlign: 'center',
    color: '#666',
    lineHeight: 20,
  },
  logoutContainer: {
    padding: 16,
  },
  logoutButton: {
    width: '100%',
  },
  transferStatus: {
    textAlign: 'center',
    marginVertical: 12,
  },
  archiveSummary: {
    marginTop: 12,
    fontWeight: 'bold',
  },
});

export default ProfileScreen;
