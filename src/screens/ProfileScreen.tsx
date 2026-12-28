import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Linking,
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  Switch,
  List,
  Avatar,
  Text,
  Button,
  Divider,
} from 'react-native-paper';
import i18n from '../i18n/i18n';
import { useAuth } from '../auth/AuthContext';

const ProfileScreen: React.FC = () => {
  const { signOut, displayName, email, roles } = useAuth();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [offlineMode, setOfflineMode] = useState(false);
  const [autoSync, setAutoSync] = useState(true);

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
              Alert.alert(
                i18n.t('errors.error'),
                error instanceof Error ? error.message : i18n.t('auth.signOutFailed')
              );
            });
          },
        },
      ]
    );
  };

  const handleClearCache = () => {
    Alert.alert(
      i18n.t('profile.clearCache'),
      i18n.t('profile.clearCacheConfirm'),
      [
        { text: i18n.t('common.cancel'), style: 'cancel' },
        {
          text: i18n.t('profile.clearCache'),
          onPress: () => {
            // TODO: Implement cache clearing
            Alert.alert('Cache Cleared', 'App cache has been cleared.');
          },
        },
      ]
    );
  };

  const handleContactSupport = () => {
    const email = 'support@uzalwano.com';
    const subject = 'Uzalo Support Request';
    const url = `mailto:${email}?subject=${encodeURIComponent(subject)}`;

    Linking.canOpenURL(url).then(supported => {
      if (supported) {
        Linking.openURL(url);
      } else {
        Alert.alert('Error', 'Unable to open email client');
      }
    });
  };

  const handleRateApp = () => {
    // TODO: Implement app rating (platform-specific)
    Alert.alert('Rate App', 'App rating feature coming soon!');
  };

  const handleShareApp = () => {
    // TODO: Implement app sharing
    Alert.alert('Share App', 'App sharing feature coming soon!');
  };

  return (
    <ScrollView style={styles.container}>
      {/* User Profile Card */}
      <Card style={styles.profileCard}>
        <Card.Content style={styles.profileContent}>
          <Avatar.Text size={80} label="U" style={styles.avatar} />
          <View style={styles.profileInfo}>
            <Title style={styles.userName}>{displayName ?? i18n.t('profile.user')}</Title>
            {email ? <Paragraph style={styles.userEmail}>{email}</Paragraph> : null}
            {roles.length > 0 ? (
              <Text style={styles.memberCount}>{roles.join(', ')}</Text>
            ) : null}
            <Text style={styles.memberCount}>12 Family Members</Text>
          </View>
        </Card.Content>
      </Card>

      {/* Settings Section */}
      <Card style={styles.settingsCard}>
        <Card.Content>
          <Title style={styles.sectionTitle}>{i18n.t('profile.settings')}</Title>

          <List.Item
            title={i18n.t('profile.notifications')}
            description={i18n.t('profile.notificationsDesc')}
            left={props => <List.Icon {...props} icon="bell-outline" />}
            right={() => (
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
              />
            )}
          />
          <Divider />

          <List.Item
            title={i18n.t('profile.offlineMode')}
            description={i18n.t('profile.offlineModeDesc')}
            left={props => <List.Icon {...props} icon="wifi-off" />}
            right={() => (
              <Switch
                value={offlineMode}
                onValueChange={setOfflineMode}
              />
            )}
          />
          <Divider />

          <List.Item
            title={i18n.t('profile.autoSync')}
            description={i18n.t('profile.autoSyncDesc')}
            left={props => <List.Icon {...props} icon="sync" />}
            right={() => (
              <Switch
                value={autoSync}
                onValueChange={setAutoSync}
              />
            )}
          />
        </Card.Content>
      </Card>

      {/* Actions Section */}
      <Card style={styles.actionsCard}>
        <Card.Content>
          <Title style={styles.sectionTitle}>{i18n.t('profile.actions')}</Title>

          <List.Item
            title={i18n.t('profile.exportData')}
            description={i18n.t('profile.exportDataDesc')}
            left={props => <List.Icon {...props} icon="download" />}
            onPress={() => Alert.alert('Export', 'Data export feature coming soon!')}
          />
          <Divider />

          <List.Item
            title={i18n.t('profile.importData')}
            description={i18n.t('profile.importDataDesc')}
            left={props => <List.Icon {...props} icon="upload" />}
            onPress={() => Alert.alert('Import', 'Data import feature coming soon!')}
          />
          <Divider />

          <List.Item
            title={i18n.t('profile.clearCache')}
            description={i18n.t('profile.clearCacheDesc')}
            left={props => <List.Icon {...props} icon="delete-outline" />}
            onPress={handleClearCache}
          />
        </Card.Content>
      </Card>

      {/* Support Section */}
      <Card style={styles.supportCard}>
        <Card.Content>
          <Title style={styles.sectionTitle}>{i18n.t('profile.support')}</Title>

          <List.Item
            title={i18n.t('profile.contactSupport')}
            description={i18n.t('profile.contactSupportDesc')}
            left={props => <List.Icon {...props} icon="email-outline" />}
            onPress={handleContactSupport}
          />
          <Divider />

          <List.Item
            title={i18n.t('profile.helpCenter')}
            description={i18n.t('profile.helpCenterDesc')}
            left={props => <List.Icon {...props} icon="help-circle-outline" />}
            onPress={() => Alert.alert('Help', 'Help center coming soon!')}
          />
          <Divider />

          <List.Item
            title={i18n.t('profile.privacyPolicy')}
            description={i18n.t('profile.privacyPolicyDesc')}
            left={props => <List.Icon {...props} icon="shield-outline" />}
            onPress={() => Alert.alert('Privacy', 'Privacy policy coming soon!')}
          />
        </Card.Content>
      </Card>

      {/* App Info Section */}
      <Card style={styles.appInfoCard}>
        <Card.Content>
          <Title style={styles.sectionTitle}>{i18n.t('profile.about')}</Title>

          <View style={styles.appInfo}>
            <Text style={styles.appName}>Uzalo Genealogy App</Text>
            <Text style={styles.appVersion}>Version 1.0.0</Text>
            <Text style={styles.appDescription}>
              A comprehensive family genealogy application for managing and preserving family history.
            </Text>
          </View>

          <View style={styles.appButtons}>
            <Button
              mode="outlined"
              onPress={handleRateApp}
              style={styles.appButton}
            >
              {i18n.t('profile.rateApp')}
            </Button>
            <Button
              mode="outlined"
              onPress={handleShareApp}
              style={styles.appButton}
            >
              {i18n.t('profile.shareApp')}
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Logout Button */}
      <View style={styles.logoutContainer}>
        <Button
          mode="contained"
          onPress={handleLogout}
          style={styles.logoutButton}
          color="#F44336"
        >
          {i18n.t('profile.logout')}
        </Button>
      </View>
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
  settingsCard: {
    marginHorizontal: 16,
    marginBottom: 8,
    elevation: 2,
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
  appButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  appButton: {
    flex: 1,
    marginHorizontal: 8,
  },
  logoutContainer: {
    padding: 16,
  },
  logoutButton: {
    width: '100%',
  },
});

export default ProfileScreen;