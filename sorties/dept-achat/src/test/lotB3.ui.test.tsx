import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthGate } from '../components/AuthGate';
import { getCsrfToken, setCsrfToken } from '../services/authClient';

const USER = {
  id: 'usr-1',
  organizationId: 'org-1',
  email: 'acheteur@example.test',
  displayName: 'Acheteuse Test',
  role: 'buyer',
};

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Dept achat — Lot B3 Interface de connexion', () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    setCsrfToken('');
    window.localStorage.clear();
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('1. sans session, affiche la page de connexion et masque l’application', async () => {
    fetchSpy.mockResolvedValueOnce(jsonResponse(401, { error: { code: 'UNAUTHENTICATED' } }));
    render(<AuthGate />);

    expect(await screen.findByRole('button', { name: /se connecter/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /se déconnecter/i })).not.toBeInTheDocument();
  });

  it('2. identifiants invalides : message générique, mot de passe effacé, aucun accès', async () => {
    fetchSpy
      .mockResolvedValueOnce(jsonResponse(401, {}))
      .mockResolvedValueOnce(jsonResponse(401, { error: { code: 'INVALID_CREDENTIALS' } }));
    const user = userEvent.setup();
    render(<AuthGate />);

    await user.type(await screen.findByLabelText(/courriel/i), 'acheteur@example.test');
    await user.type(screen.getByLabelText(/mot de passe/i), 'mauvais-mot-de-passe');
    await user.click(screen.getByRole('button', { name: /se connecter/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Identifiants invalides.');
    expect(screen.getByLabelText(/mot de passe/i)).toHaveValue('');
    expect(screen.queryByRole('button', { name: /se déconnecter/i })).not.toBeInTheDocument();
  });

  it('3. connexion réussie : affiche l’application, garde le jeton CSRF en mémoire (pas dans localStorage) ; la déconnexion l’envoie', async () => {
    fetchSpy
      .mockResolvedValueOnce(jsonResponse(401, {}))
      .mockResolvedValueOnce(jsonResponse(200, { user: USER, csrfToken: 'csrf-de-test' }))
      .mockResolvedValueOnce(jsonResponse(200, { loggedOut: true }));
    const user = userEvent.setup();
    render(<AuthGate />);

    await user.type(await screen.findByLabelText(/courriel/i), USER.email);
    await user.type(screen.getByLabelText(/mot de passe/i), 'un-mot-de-passe-valide');
    await user.click(screen.getByRole('button', { name: /se connecter/i }));

    const logout = await screen.findByRole('button', { name: /se déconnecter/i });
    // Le nom figure dans la barre supérieure (et dans l'accueil de l'Assistant).
    expect(within(screen.getByRole('banner')).getByText(/Acheteuse Test/)).toBeInTheDocument();
    expect(getCsrfToken()).toBe('csrf-de-test');
    expect(JSON.stringify({ ...window.localStorage })).not.toContain('csrf-de-test');

    await user.click(logout);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /se connecter/i })).toBeInTheDocument(),
    );

    const logoutCall = fetchSpy.mock.calls[2];
    expect(String(logoutCall[0])).toContain('/api/auth/logout');
    expect(new Headers((logoutCall[1] as RequestInit).headers).get('X-CSRF-Token')).toBe('csrf-de-test');
    expect(getCsrfToken()).toBe('');
  });

  it('4. une session déjà valide ouvre directement l’application', async () => {
    fetchSpy.mockResolvedValueOnce(jsonResponse(200, { user: USER, csrfToken: 'csrf-existant' }));
    render(<AuthGate />);
    expect(await screen.findByRole('button', { name: /se déconnecter/i })).toBeInTheDocument();
  });

  it('5. trop de tentatives (429) : message dédié', async () => {
    fetchSpy
      .mockResolvedValueOnce(jsonResponse(401, {}))
      .mockResolvedValueOnce(jsonResponse(429, { error: { code: 'RATE_LIMIT_EXCEEDED' } }));
    const user = userEvent.setup();
    render(<AuthGate />);

    await user.type(await screen.findByLabelText(/courriel/i), 'x@example.test');
    await user.type(screen.getByLabelText(/mot de passe/i), 'abcdefghijkl');
    await act(async () => {
      await user.click(screen.getByRole('button', { name: /se connecter/i }));
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/trop de tentatives/i);
  });
});
