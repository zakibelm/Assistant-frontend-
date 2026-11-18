import { useCallback, useEffect, useState } from 'react';
import App from '../App';
import { LoginPage } from '../pages/LoginPage';
import {
  fetchCurrentUser,
  loginRequest,
  logoutRequest,
  onUnauthorized,
  type AuthUser,
} from '../services/authClient';

type GateState =
  | { status: 'loading' }
  | { status: 'anonymous'; notice: string | null }
  | { status: 'authenticated'; user: AuthUser };

export function AuthGate() {
  const [state, setState] = useState<GateState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    fetchCurrentUser()
      .then((user) => {
        if (cancelled) return;
        setState(
          user
            ? { status: 'authenticated', user }
            : { status: 'anonymous', notice: null },
        );
      })
      .catch(() => {
        if (!cancelled) {
          setState({
            status: 'anonymous',
            notice: 'Impossible de vérifier votre session. Réessayez.',
          });
        }
      });

    onUnauthorized(() => {
      setState({ status: 'anonymous', notice: 'Votre session a expiré. Reconnectez-vous.' });
    });

    return () => {
      cancelled = true;
      onUnauthorized(null);
    };
  }, []);

  const handleLogin = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      const result = await loginRequest(email, password);
      if (!result.ok) return result.message;
      setState({ status: 'authenticated', user: result.user });
      return null;
    },
    [],
  );

  const handleLogout = useCallback(async () => {
    await logoutRequest();
    setState({ status: 'anonymous', notice: 'Vous êtes déconnecté.' });
  }, []);

  if (state.status === 'loading') {
    return (
      <div className="fond-app flex min-h-dvh items-center justify-center text-sm text-[var(--color-encre-2)]" role="status">
        Chargement…
      </div>
    );
  }

  if (state.status === 'anonymous') {
    return <LoginPage onSubmit={handleLogin} notice={state.notice} />;
  }

  return <App currentUser={state.user} onLogout={handleLogout} />;
}
