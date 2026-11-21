// src/components/LoginView.tsx
// Ecran de connexion et d'inscription — Z12 AI CFO Suite
//
// Autonome : toutes les couleurs et la police sont fixees ici. Cet ecran s'affiche
// avant le Studio, dont la feuille de style n'est pas encore chargee.
import React, { useEffect, useState, FormEvent } from "react";
import { LANDING_URL } from "../utils/nav";
import { Portrait } from "../atelier/Portrait";
import LOGO_Z12 from "../atelier/img/logo-z12.webp";

// Les neuf spécialistes, dans l'ordre de l'orchestrateur (portraits décoratifs de l'écran d'accueil).
const EQUIPE = ["TaxAgent","AuditAgent","CashFlowAgent","ComplianceAgent","FinancialAgent","InvestmentAgent","OCRAgent","VeilleAgent","SubventionsAgent"];

const GOOGLE_LOGIN_ENABLED = (import.meta as any).env?.VITE_GOOGLE_LOGIN === "1";
const MIN_PASSWORD = 10;

const C = {
  bg: "#0E0D0B", surface: "#16140F", surface2: "#1C1A14", line: "#2A2720",
  ink: "#F5F2E8", ink2: "#B8B2A0", ink3: "#8A8474", accent: "#10B981",
  warn: "#F0865A", warnBg: "rgba(220,60,0,.12)",
};
const FONT = "'Hanken Grotesk', 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

type Mode = "login" | "register";

interface LoginViewProps {
  onLogin: (email: string, password: string) => Promise<boolean>;
  onRegister?: (email: string, password: string, name?: string, inviteCode?: string) => Promise<boolean>;
  initialMode?: Mode;
  loading?: boolean;
  error?: string | null;
}

const inputStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box", padding: "10px 14px",
  background: C.surface2, border: `1px solid ${C.line}`, borderRadius: 8,
  fontSize: 14, color: C.ink, fontFamily: FONT, outline: "none",
};
const labelStyle: React.CSSProperties = { fontSize: 12, color: C.ink2, display: "block", marginBottom: 6 };

export function LoginView({ onLogin, onRegister, initialMode = "login", loading = false, error = null }: LoginViewProps) {
  const [mode, setMode] = useState<Mode>(onRegister ? initialMode : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  // Inscription sur invitation : le serveur dit si un code est exigé. Un lien d'invitation
  // (/register?code=…) remplit le champ. Le serveur reste seul juge de la validité du code.
  const [registrationMode, setRegistrationMode] = useState<"invite" | "open" | "closed">("invite");
  const [inviteCode, setInviteCode] = useState(() => {
    try { return new URLSearchParams(window.location.search).get("code") || ""; } catch { return ""; }
  });
  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/local/registration-mode")
      .then(res => (res.ok ? res.json() : null))
      .then(data => { if (!cancelled && data && ["invite", "open", "closed"].includes(data.mode)) setRegistrationMode(data.mode); })
      .catch(() => { /* sans réponse, on garde le mode le plus strict : le code est demandé */ });
    return () => { cancelled = true; };
  }, []);

  // La page n'a pas encore de feuille de style : on neutralise la marge du navigateur.
  useEffect(() => {
    const previous = { margin: document.body.style.margin, background: document.body.style.background };
    document.body.style.margin = "0";
    document.body.style.background = "var(--bg)";
    return () => {
      document.body.style.margin = previous.margin;
      document.body.style.background = previous.background;
    };
  }, []);

  const switchMode = (next: Mode) => {
    setMode(next);
    setLocalError(null);
    window.history.replaceState(null, "", (next === "register" ? "/register" : "/login") + (next === "register" ? window.location.search : ""));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!email.trim() || !password) {
      setLocalError("Adresse courriel et mot de passe requis");
      return;
    }
    if (mode === "register" && password.length < MIN_PASSWORD) {
      setLocalError(`Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères`);
      return;
    }
    if (mode === "register" && registrationMode === "closed") {
      setLocalError("Les inscriptions sont fermées pour le moment");
      return;
    }
    if (mode === "register" && registrationMode === "invite" && !inviteCode.trim()) {
      setLocalError("Un code d'invitation est requis pour créer un compte");
      return;
    }
    setSubmitting(true);
    const ok = mode === "register" && onRegister
      ? await onRegister(email.trim(), password, name.trim() || undefined,
          registrationMode === "invite" ? inviteCode.trim() : undefined)
      : await onLogin(email.trim(), password);
    if (!ok) setSubmitting(false);
  };

  const isRegister = mode === "register";
  const busy = submitting || loading;
  const displayError = localError || error;

  return (
    <div className="connexion">
      <section className="connexion-scene" aria-label="Z12 AI CFO Suite">
        <img className="connexion-logo" src={LOGO_Z12} alt="Z12 AI CFO Suite" width={76} height={52} />
        <div>
          <p className="connexion-promesse">Votre bureau CPA, <em>au travail</em>.</p>
          <div className="connexion-equipe" aria-hidden="true">
            {EQUIPE.map((id) => <Portrait key={id} agentId={id} taille={52} decoratif />)}
          </div>
          <div className="connexion-legende">Un orchestrateur · 9 spécialistes IA · Direction financière augmentée</div>
        </div>
      </section>

      <div className="connexion-cote">
      <div className="connexion-carte">
        <h1>
          {isRegister ? "Créer un compte" : "Connexion"}
        </h1>
        <p className="chapo">
          {isRegister ? "Ouvrez votre accès à l'équipe CPA virtuelle" : "Accédez à votre équipe CPA virtuelle"}
        </p>

        <form onSubmit={handleSubmit} className="connexion-form">
          {isRegister && (
            <div className="champ">
              <label htmlFor="z12-name">Nom (facultatif)</label>
              <input id="z12-name" type="text" autoComplete="name" value={name} onChange={e => setName(e.target.value)}
                disabled={busy} />
            </div>
          )}
          <div className="champ">
            <label htmlFor="z12-email">Adresse courriel</label>
            <input id="z12-email" type="email" autoComplete="email" spellCheck={false} value={email} onChange={e => setEmail(e.target.value)}
              placeholder="vous@exemple.com" disabled={busy} />
          </div>
          <div className="champ">
            <label htmlFor="z12-password">Mot de passe</label>
            <input id="z12-password" type="password" autoComplete={isRegister ? "new-password" : "current-password"}
              value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••••"
              disabled={busy} />
            {isRegister && (
              <div className="aide">{MIN_PASSWORD} caractères minimum</div>
            )}
          </div>

          {isRegister && registrationMode === "invite" && (
            <div className="champ">
              <label htmlFor="z12-invite">Code d'invitation</label>
              <input id="z12-invite" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false}
                value={inviteCode} onChange={e => setInviteCode(e.target.value)} placeholder="ABCD-EFGH-JKLM"
                disabled={busy} style={{ letterSpacing: "0.08em" }} />
              <div className="aide">L'accès se fait sur invitation.</div>
            </div>
          )}
          {isRegister && registrationMode === "closed" && (
            <div style={{ fontSize: 13, color: "var(--ink-2)" }}>Les inscriptions sont fermées pour le moment.</div>
          )}

          {displayError && (
            <div role="alert" className="alerte">
              {displayError}
            </div>
          )}

          <button type="submit" disabled={busy} className="bouton-principal">
            {busy ? "Un instant…" : isRegister ? "Créer mon compte" : "Se connecter"}
          </button>
        </form>

        {onRegister && (
          <p className="connexion-bascule">
            {isRegister ? "Déjà un compte ? " : "Pas encore de compte ? "}
            <button type="button" className="lien-bouton" onClick={() => switchMode(isRegister ? "login" : "register")}>
              {isRegister ? "Se connecter" : "S'inscrire"}
            </button>
          </p>
        )}

        {GOOGLE_LOGIN_ENABLED && (
          <div style={{ marginTop: 20, textAlign: "center" }}>
            <a href="/api/auth/google" style={{
              display: "block", padding: 10, borderRadius: 8, border: "1px solid var(--line)",
              fontSize: 13, color: "var(--ink-2)", textDecoration: "none",
            }}>
              Continuer avec Google
            </a>
          </div>
        )}

      <a href={LANDING_URL} className="connexion-retour">
        ← Retour à la présentation
      </a>
      </div>
      </div>
    </div>
  );
}

export default LoginView;
