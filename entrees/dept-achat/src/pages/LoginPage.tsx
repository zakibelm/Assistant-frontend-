import { type FormEvent, useState } from 'react';
import { LogIn } from 'lucide-react';

interface LoginPageProps {
  onSubmit: (email: string, password: string) => Promise<string | null>;
  notice?: string | null;
}

export function LoginPage({ onSubmit, notice = null }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    const message = await onSubmit(email.trim(), password);
    setPassword('');
    setError(message);
    setSubmitting(false);
  }

  return (
    <div className="v35-canvas-bg flex min-h-dvh items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        aria-labelledby="login-title"
        className="v35-glass w-full max-w-sm space-y-5 rounded-2xl border border-indigo-950/10 p-6 shadow-sm"
      >
        <div>
          <h1 id="login-title" className="font-display text-xl font-semibold text-slate-900">
            Dept achat
          </h1>
          <p className="mt-1 text-sm text-slate-600">Connectez-vous pour continuer.</p>
        </div>

        {notice && (
          <p role="status" className="rounded-xl bg-indigo-50 px-3 py-2 text-sm text-indigo-900">
            {notice}
          </p>
        )}

        <div className="space-y-1.5">
          <label htmlFor="login-email" className="text-sm font-medium text-slate-800">
            Courriel
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-indigo-950/15 bg-white/90 px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-700"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="login-password" className="text-sm font-medium text-slate-800">
            Mot de passe
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-indigo-950/15 bg-white/90 px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-700"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-accent-strong)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4a37c0] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          {submitting ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </div>
  );
}
