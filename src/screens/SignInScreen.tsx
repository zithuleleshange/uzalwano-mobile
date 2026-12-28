import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Text, Title } from 'react-native-paper';
import { useAuth } from '../auth/AuthContext';
import i18n from '../i18n/i18n';

const SignInScreen: React.FC = () => {
  const { canSignIn, error, isConfigured, isLoading, redirectUri, signIn } = useAuth();

  return (
    <View style={styles.container}>
      <Title style={styles.title}>Uzalwano</Title>
      <Text style={styles.description}>{i18n.t('auth.signInDescription')}</Text>

      {!isConfigured ? (
        <Text style={styles.message}>{i18n.t('auth.configurationRequired')}</Text>
      ) : (
        <>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button
            mode="contained"
            icon="login"
            disabled={!canSignIn || isLoading}
            onPress={() => { void signIn(); }}
            style={styles.button}
          >
            {i18n.t('auth.signIn')}
          </Button>
          <Text style={styles.redirectLabel}>{i18n.t('auth.redirectUri')}</Text>
          <Text selectable style={styles.redirectUri}>{redirectUri}</Text>
          {Platform.OS === 'web' ? (
            <Text style={styles.webNotice}>{i18n.t('auth.webSessionNote')}</Text>
          ) : null}
          {isLoading ? <ActivityIndicator style={styles.progress} /> : null}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  title: {
    textAlign: 'center',
    fontSize: 28,
    marginBottom: 8,
  },
  description: {
    textAlign: 'center',
    marginBottom: 24,
  },
  message: {
    textAlign: 'center',
    color: '#666',
  },
  error: {
    color: '#D32F2F',
    marginBottom: 16,
    textAlign: 'center',
  },
  button: {
    marginBottom: 24,
  },
  redirectLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  redirectUri: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
  webNotice: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 16,
  },
  progress: {
    marginTop: 16,
  },
});

export default SignInScreen;
