import { type FormEvent, useRef, useState } from 'react';
import { LogIn, ShoppingCart } from 'lucide-react';
import { useVieEcran } from '../components/motion/vie';
import { VisuelOrganique } from '../components/studio/VisuelOrganique';

interface LoginPageProps {
  onSubmit: (email: string, password: string) => Promise<string | null>;
  notice?: string | null;
}

const CHAMP =
  'anneau cible mt-1.5 min-h-11 w-full rounded-xl border border-[var(--color-filet)] bg-[var(--color-surface)] px-3.5 text-[15px] text-[var(--color-encre)]';

export function LoginPage({ onSubmit, notice = null }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const pageRef = useRef<HTMLDivElement | null>(null);
  useVieEcran(pageRef);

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
    <div ref={pageRef} className="fond-app flex min-h-dvh items-stretch gap-6 p-3 sm:p-4 lg:p-6">
      <aside className="bandeau hidden flex-1 flex-col justify-between p-10 lg:flex">
        <p aria-hidden="true" className="font-display text-lg font-bold text-[var(--color-encre)]">Dept achat</p>
        <div aria-hidden="true" className="mx-auto h-80 w-80"><VisuelOrganique cle="connexion" /></div>
        <p className="max-w-sm font-display text-[28px] font-semibold leading-tight text-[var(--color-encre)]">
          Demandes, engagements et fournisseurs, au même endroit.
        </p>
      </aside>
      <div className="flex flex-1 flex-col items-center justify-center px-1 py-8">
      <div className="w-full max-w-[400px]">
        <div data-entree className="mb-6 flex items-center gap-3">
          <span aria-hidden="true" className="menu-degrade flex h-11 w-11 items-center justify-center rounded-2xl text-[var(--color-accent-menu)]">
            <ShoppingCart className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-bold leading-tight text-[var(--color-encre)]">Dept achat</p>
            <p className="text-[13px] text-[var(--color-encre-2)]">Gestion des achats départementaux</p>
          </div>
        </div>

        <form
          data-entree
          onSubmit={handleSubmit}
          aria-labelledby="login-title"
          className="carte space-y-5 p-6 sm:p-7"
        >
          <div>
            <h1 id="login-title" data-titre className="font-display text-2xl font-bold text-[var(--color-encre)]">
              Connexion
            </h1>
            <p className="mt-1 text-sm text-[var(--color-encre-2)]">Connectez-vous pour continuer.</p>
          </div>

          {notice && (
            <p role="status" className="rounded-xl bg-[var(--color-lavande)] px-3.5 py-2.5 text-sm font-medium text-[var(--color-accent-fort)]">
              {notice}
            </p>
          )}

          <div>
            <label htmlFor="login-email" className="text-sm font-semibold text-[var(--color-encre)]">
              Courriel
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={CHAMP}
            />
          </div>

          <div>
            <label htmlFor="login-password" className="text-sm font-semibold text-[var(--color-encre)]">
              Mot de passe
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={CHAMP}
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-[var(--color-negatif-doux)] px-3.5 py-2.5 text-sm font-semibold text-[var(--color-negatif)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="pressable anneau btn-action inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-4 text-[15px] font-semibold disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>
      </div>
      </div>
    </div>
  );
}
