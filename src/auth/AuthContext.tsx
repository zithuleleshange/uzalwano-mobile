import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import * as AuthSession from 'expo-auth-session';
import * as SecureStore from 'expo-secure-store';
import { Permission, getRoles, getUserDetails, hasPermission } from './authorization';
import { apiService } from '../services/ApiService';
import i18n from '../i18n/i18n';

const TOKEN_STORAGE_KEY = 'uzalwano.oauth.tokens';
const TOKEN_REFRESH_MARGIN_MS = 30_000;

interface StoredTokens {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  expiresAt: number;
}

let webTokens: StoredTokens | null = null;

interface AuthContextValue {
  isConfigured: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  canSignIn: boolean;
  error: string | null;
  redirectUri: string;
  roles: string[];
  displayName?: string;
  email?: string;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  can: (permission: Permission) => boolean;
}

const redirectUri = AuthSession.makeRedirectUri({
  scheme: 'uzalwano',
  path: 'oauthredirect',
});

const unconfiguredAuth: AuthContextValue = {
  isConfigured: false,
  isLoading: false,
  isAuthenticated: false,
  canSignIn: false,
  error: i18n.t('auth.configurationRequired'),
  redirectUri,
  roles: [],
  signIn: async () => {},
  signOut: async () => {},
  can: () => false,
};

const AuthContext = createContext<AuthContextValue>(unconfiguredAuth);

export function AuthProvider({ children }: React.PropsWithChildren) {
  const issuer = process.env.EXPO_PUBLIC_OIDC_ISSUER?.trim().replace(/\/+$/, '') ?? '';
  const clientId = process.env.EXPO_PUBLIC_OIDC_CLIENT_ID?.trim() ?? '';

  if (!issuer || !clientId) {
    return <AuthContext.Provider value={unconfiguredAuth}>{children}</AuthContext.Provider>;
  }

  return (
    <ConfiguredAuthProvider issuer={issuer} clientId={clientId}>
      {children}
    </ConfiguredAuthProvider>
  );
}

function ConfiguredAuthProvider({
  children,
  issuer,
  clientId,
}: React.PropsWithChildren<{ issuer: string; clientId: string }>) {
  const [discovery, setDiscovery] = useState<AuthSession.DiscoveryDocument | null>(null);
  const [discoveryLoading, setDiscoveryLoading] = useState(true);
  const [secureStoreAvailable, setSecureStoreAvailable] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [tokens, setTokens] = useState<StoredTokens | null>(null);
  const [error, setError] = useState<string | null>(null);
  const tokensRef = useRef<StoredTokens | null>(null);
  const refreshPromise = useRef<Promise<StoredTokens | null> | null>(null);
  const handledCode = useRef<string | null>(null);

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId,
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      scopes: ['openid', 'profile', 'email'],
      usePKCE: true,
    },
    discovery
  );

  const updateTokens = useCallback(async (value: StoredTokens | null) => {
    if (Platform.OS === 'web') {
      webTokens = value;
      tokensRef.current = value;
      setTokens(value);
      return;
    }

    if (!secureStoreAvailable) {
      if (value) {
        throw new Error(i18n.t('auth.secureStoreUnavailable'));
      }
      tokensRef.current = null;
      setTokens(null);
      return;
    }

    if (value) {
      await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, JSON.stringify(value), {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    } else {
      try {
        await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
      } finally {
        tokensRef.current = null;
        setTokens(null);
      }
      return;
    }

    tokensRef.current = value;
    setTokens(value);
  }, [secureStoreAvailable]);

  const refreshTokens = useCallback(async (
    current: StoredTokens
  ): Promise<StoredTokens | null> => {
    if (!current.refreshToken || !discovery) return null;
    if (refreshPromise.current) return refreshPromise.current;

    const refresh = AuthSession.refreshAsync(
      { clientId, refreshToken: current.refreshToken },
      discovery
    ).then(async refreshed => {
      if (tokensRef.current !== current) return null;

      const nextTokens: StoredTokens = {
        accessToken: refreshed.accessToken,
        expiresAt: Date.now() + (refreshed.expiresIn ?? 0) * 1000,
        ...(refreshed.refreshToken ?? current.refreshToken
          ? { refreshToken: refreshed.refreshToken ?? current.refreshToken }
          : {}),
        ...(refreshed.idToken ?? current.idToken
          ? { idToken: refreshed.idToken ?? current.idToken }
          : {}),
      };
      await updateTokens(nextTokens);
      return nextTokens;
    }).finally(() => {
      refreshPromise.current = null;
    });

    refreshPromise.current = refresh;
    return refresh;
  }, [clientId, discovery, updateTokens]);

  const signOut = useCallback(async () => {
    const current = tokensRef.current;
    try {
      if (current?.refreshToken && discovery?.revocationEndpoint) {
        await AuthSession.revokeAsync(
          {
            clientId,
            token: current.refreshToken,
            tokenTypeHint: AuthSession.TokenTypeHint.RefreshToken,
          },
          discovery
        );
      }
    } finally {
      await updateTokens(null);
      setError(null);
    }
  }, [clientId, discovery, updateTokens]);

  const getValidAccessToken = useCallback(async () => {
    const current = tokensRef.current;
    if (!current) return null;

    if (current.expiresAt > Date.now() + TOKEN_REFRESH_MARGIN_MS) {
      return current.accessToken;
    }

    try {
      const refreshed = await refreshTokens(current);
      if (refreshed) return refreshed.accessToken;
    } catch (refreshError) {
      console.warn('Unable to refresh the sign-in session:', refreshError);
    }

    await updateTokens(null);
    return null;
  }, [refreshTokens, updateTokens]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      setSecureStoreAvailable(true);
      return;
    }

    let active = true;
    SecureStore.isAvailableAsync()
      .then(available => {
        if (!active) return;
        setSecureStoreAvailable(available);
        if (!available) setError(i18n.t('auth.secureStoreUnavailable'));
      })
      .catch(storageError => {
        if (!active) return;
        console.error('Unable to check SecureStore availability:', storageError);
        setSecureStoreAvailable(false);
        setError(i18n.t('auth.secureStoreUnavailable'));
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setDiscoveryLoading(true);
    setError(null);

    AuthSession.fetchDiscoveryAsync(issuer)
      .then(result => {
        if (active) setDiscovery(result);
      })
      .catch(discoveryError => {
        if (active) {
          setError(
            discoveryError instanceof Error
              ? discoveryError.message
              : i18n.t('auth.discoveryFailed')
          );
        }
      })
      .finally(() => {
        if (active) setDiscoveryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [issuer]);

  useEffect(() => {
    if (discoveryLoading || secureStoreAvailable === null) return;
    let active = true;

    const restoreSession = async () => {
      if (!secureStoreAvailable) {
        setIsLoading(false);
        return;
      }

      try {
        const serialized = Platform.OS === 'web'
          ? (webTokens ? JSON.stringify(webTokens) : null)
          : await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
        if (!serialized) return;

        const stored = JSON.parse(serialized) as StoredTokens;
        if (!stored.accessToken || !Number.isFinite(stored.expiresAt)) {
          await updateTokens(null);
          return;
        }

        tokensRef.current = stored;
        let restored = stored;
        if (stored.expiresAt <= Date.now() + TOKEN_REFRESH_MARGIN_MS) {
          restored = (await refreshTokens(stored)) ?? stored;
        }

        if (active && restored.expiresAt > Date.now()) {
          tokensRef.current = restored;
          setTokens(restored);
        } else {
          await updateTokens(null);
        }
      } catch (restoreError) {
        if (active) {
          setError(
            restoreError instanceof Error
              ? restoreError.message
              : i18n.t('auth.sessionRestoreFailed')
          );
        }
        tokensRef.current = null;
        setTokens(null);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void restoreSession();
    return () => {
      active = false;
    };
  }, [discoveryLoading, refreshTokens, secureStoreAvailable, updateTokens]);

  useEffect(() => {
    if (response?.type === 'error') {
      setError(response.error?.description ?? i18n.t('auth.signInFailed'));
      return;
    }
    if (response?.type !== 'success' || !request || !discovery) return;

    const code = response.params.code;
    if (!code || handledCode.current === code) return;
    handledCode.current = code;

    const exchangeCode = async () => {
      try {
        const result = await AuthSession.exchangeCodeAsync(
          {
            clientId,
            code,
            redirectUri,
            extraParams: { code_verifier: request.codeVerifier ?? '' },
          },
          discovery
        );
        await updateTokens({
          accessToken: result.accessToken,
          expiresAt: Date.now() + (result.expiresIn ?? 0) * 1000,
          ...(result.refreshToken ? { refreshToken: result.refreshToken } : {}),
          ...(result.idToken ? { idToken: result.idToken } : {}),
        });
        setError(null);
      } catch (exchangeError) {
        handledCode.current = null;
        setError(
          exchangeError instanceof Error
            ? exchangeError.message
            : i18n.t('auth.signInFailed')
        );
      }
    };

    void exchangeCode();
  }, [clientId, discovery, request, response, updateTokens]);

  useEffect(() => {
    apiService.setAuthHandlers(getValidAccessToken, () => {
      void updateTokens(null).catch(storageError => {
        console.error('Unable to clear the expired sign-in session:', storageError);
      });
    });
    return () => apiService.setAuthHandlers(null, null);
  }, [getValidAccessToken, updateTokens]);

  const signIn = useCallback(async () => {
    setError(null);
    if (!request || !discovery) {
      setError(i18n.t('auth.notReady'));
      return;
    }
    try {
      const result = await promptAsync();
      if (result.type === 'error') {
        setError(result.error?.description ?? i18n.t('auth.signInFailed'));
      }
    } catch (signInError) {
      setError(
        signInError instanceof Error
          ? signInError.message
          : i18n.t('auth.signInFailed')
      );
    }
  }, [discovery, promptAsync, request]);

  const roles = useMemo(() => getRoles(tokens?.accessToken), [tokens?.accessToken]);
  const userDetails = useMemo(
    () => getUserDetails(tokens?.idToken, tokens?.accessToken),
    [tokens?.accessToken, tokens?.idToken]
  );
  const can = useCallback(
    (permission: Permission) => hasPermission(roles, permission),
    [roles]
  );

  const value: AuthContextValue = {
    isConfigured: true,
    isLoading: isLoading || discoveryLoading || secureStoreAvailable === null,
    isAuthenticated: Boolean(tokens && tokens.expiresAt > Date.now()),
    canSignIn: Boolean(request && discovery && secureStoreAvailable),
    error,
    redirectUri,
    roles,
    ...userDetails,
    signIn,
    signOut,
    can,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
