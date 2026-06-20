import React, { createContext, useContext, useState, useEffect } from 'react';
import { fetchAuthSession } from '@aws-amplify/auth';
import { Hub } from 'aws-amplify/utils';
import { setApiUserId } from '../api';
import LoginPage from '../pages/LoginPage';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export default function AuthWrapper({ children }) {
  const [status, setStatus] = useState('loading');
  const [user, setUser] = useState(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const session = await fetchAuthSession();
        if (session?.tokens?.idToken) {
          const payload = session.tokens.idToken.payload;
          const userData = {
            userId: payload.sub,
            name: payload.name || payload.email || '',
            picture: payload.picture || null,
            email: payload.email || '',
          };
          setApiUserId(payload.sub);
          setUser(userData);
          setStatus('authenticated');
        } else {
          setStatus('unauthenticated');
        }
      } catch {
        setStatus('unauthenticated');
      }
    };

    checkAuth();

    const unsub = Hub.listen('auth', ({ payload }) => {
      if (payload.event === 'signedIn') checkAuth();
      if (payload.event === 'signedOut') {
        setUser(null);
        setStatus('unauthenticated');
      }
    });

    return unsub;
  }, []);

  if (status === 'loading') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#222831' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (status === 'unauthenticated') return <LoginPage />;

  return (
    <AuthContext.Provider value={user}>
      {children}
    </AuthContext.Provider>
  );
}
