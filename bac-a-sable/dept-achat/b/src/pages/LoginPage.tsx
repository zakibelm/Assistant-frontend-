import { type FormEvent, useRef, useState } from 'react';
import { LogIn, ShoppingCart } from 'lucide-react';
import { useVieEcran } from '../components/motion/vie';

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
    <div ref={pageRef} className="fond-app grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Panneau de marque : le dégradé du menu, sans chiffre inventé */}
      <section aria-label="Dept achat" data-preuve className="menu-degrade flex flex-col justify-between gap-6 px-6 py-6 text-[var(--color-sur-menu)] sm:px-10 lg:py-12">
        <div data-entree className="flex items-center gap-3">
          <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-accent)] text-white">
            <ShoppingCart className="h-5 w-5" />
          </span>
          <p className="font-display text-lg font-bold text-white">Dept achat</p>
        </div>
        <div className="hidden max-w-md lg:block">
          <p data-entree className="font-display text-[32px] font-bold leading-tight text-white">
            Gestion des processus d’achats départementaux avec suivi des approbations intégrées.
          </p>
          <p data-entree className="mt-6 border-t border-white/15 pt-4 text-[15px] text-[var(--color-sur-menu)]">Budget · engagé · réalisé, calculés à partir du journal des écritures.</p>
        </div>
        <p className="hidden text-[13px] text-[var(--color-accent-menu)] lg:block">fr-CA · CAD · America/Toronto</p>
      </section>

      <div className="flex items-start justify-center px-4 py-8 sm:items-center sm:py-12">
        <form
          data-entree
          onSubmit={handleSubmit}
          aria-labelledby="login-title"
          className="w-full max-w-[380px] space-y-5"
        >
          <div>
            <h1 id="login-title" data-titre className="font-display text-[28px] font-bold text-[var(--color-encre)]">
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
            <input id="login-email" type="email" autoComplete="username" spellCheck={false} required value={email} onChange={(e) => setEmail(e.target.value)} className={CHAMP} />
          </div>

          <div>
            <label htmlFor="login-password" className="text-sm font-semibold text-[var(--color-encre)]">
              Mot de passe
            </label>
            <input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={CHAMP} />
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
  );
}
