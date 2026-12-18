import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AuthContext from './authContextObject';
import api, { getApiErrorMessage, setUnauthorizedHandler } from '../services/api';
import { TOKEN_STORAGE_KEY } from '../utils/auth';

/*
 * MVP Auth Storage Note:
 * This development MVP persists the JWT in browser sessionStorage (scoped to the current tab)
 * and always re-verifies the user's identity and role via GET /api/auth/me on reload.
 * Production deployments should harden token handling (for example, HttpOnly Secure SameSite
 * cookies with CSRF protection and short-lived access tokens).
 */

const readStoredToken = () => {
  if (typeof window === 'undefined') {
    return null;
  }
  return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
};

const persistToken = (token) => {
  if (typeof window === 'undefined') {
    return;
  }
  if (token) {
    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => readStoredToken());
  const [isAuthLoading, setIsAuthLoading] = useState(() => Boolean(readStoredToken()));
  const [authError, setAuthError] = useState('');

  const clearSession = useCallback(() => {
    persistToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError('');
  }, []);

  const verifyStoredSession = useCallback(async () => {
    const existingToken = readStoredToken();
    if (!existingToken) {
      setIsAuthLoading(false);
      return null;
    }

    try {
      const response = await api.get('/auth/me');
      const verifiedUser = response.data?.user || null;
      if (!verifiedUser) {
        clearSession();
        return null;
      }
      setToken(existingToken);
      setUser(verifiedUser);
      setAuthError('');
      return verifiedUser;
    } catch (error) {
      clearSession();
      const status = error?.response?.status;
      if (status === 401 || status === 403) {
        setAuthError(getApiErrorMessage(error, 'Your session has expired. Please sign in again.'));
      }
      return null;
    } finally {
      setIsAuthLoading(false);
    }
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    if (!readStoredToken()) {
      clearSession();
      setIsAuthLoading(false);
      return null;
    }
    setIsAuthLoading(true);
    return verifyStoredSession();
  }, [clearSession, verifyStoredSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [clearSession]);

  useEffect(() => {
    if (!readStoredToken()) {
      return;
    }

    let cancelled = false;
    api
      .get('/auth/me')
      .then((response) => {
        if (cancelled) {
          return;
        }
        const verifiedUser = response.data?.user || null;
        if (!verifiedUser) {
          clearSession();
        } else {
          setUser(verifiedUser);
          setAuthError('');
        }
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        clearSession();
        const status = error?.response?.status;
        if (status === 401 || status === 403) {
          setAuthError(
            getApiErrorMessage(error, 'Your session has expired. Please sign in again.')
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsAuthLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    setAuthError('');
    try {
      const response = await api.post('/auth/login', credentials);
      const { token: nextToken, user: authenticatedUser } = response.data || {};

      if (!nextToken || !authenticatedUser) {
        throw new Error('Unexpected response from authentication server.');
      }

      persistToken(nextToken);
      setToken(nextToken);
      setUser(authenticatedUser);
      return authenticatedUser;
    } catch (error) {
      const message = getApiErrorMessage(error, 'Login failed. Please check your credentials.');
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const register = useCallback(async (registrationPayload) => {
    setAuthError('');
    try {
      const response = await api.post('/auth/register', registrationPayload);
      const { token: nextToken, user: registeredUser } = response.data || {};

      if (!nextToken || !registeredUser) {
        throw new Error('Unexpected response from registration server.');
      }

      persistToken(nextToken);
      setToken(nextToken);
      setUser(registeredUser);
      return response.data;
    } catch (error) {
      const message = getApiErrorMessage(error, 'Registration failed. Please check your details.');
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setAuthError('');
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isAuthLoading,
      authError,
      clearAuthError,
      login,
      register,
      logout,
      refreshUser,
    }),
    [
      user,
      token,
      isAuthLoading,
      authError,
      clearAuthError,
      login,
      register,
      logout,
      refreshUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
