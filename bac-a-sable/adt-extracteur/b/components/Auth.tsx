import React, { useState } from "react";
import { supabase } from "../services/supabaseService";
import {
  Mail,
  Lock,
  Loader2,
  LogIn,
  UserPlus,
  ArrowLeft,
  KeyRound,
  AlertCircle,
  User,
  Phone,
  Hash,
} from "lucide-react";

const Auth: React.FC = () => {
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [dome, setDome] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const getInternalEmail = (domeVal: string) =>
    `${domeVal.toLowerCase().trim()}@adt.system`;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: getInternalEmail(dome),
          password: employeeId,
        });
        if (error)
          throw new Error(
            "Dôme ou ID employé incorrect. Si vous n'avez pas de compte, cliquez sur 'S'inscrire ici'.",
          );
      } else if (mode === "register") {
        const { error, data } = await supabase.auth.signUp({
          email: getInternalEmail(dome),
          password: employeeId,
          options: {
            data: {
              full_name: fullName,
              real_email: email,
              phone: phone,
              dome: dome,
              employee_id: employeeId,
            },
          },
        });

        if (error) {
          if (error.message.includes("User already registered")) {
            throw new Error(
              "Ce Dôme est déjà enregistré. Veuillez vous connecter avec votre ID employé.",
            );
          }
          throw error;
        }

        if (data?.user && data.session === null) {
          setMessage({
            type: "success",
            text: "Inscription réussie ! Vous pouvez maintenant vous connecter.",
          });
        } else {
          setMessage({ type: "success", text: "Compte créé avec succès !" });
        }
        setTimeout(() => setMode("login"), 2000);
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const basculer = (cible: "login" | "register") => {
    setMode(cible);
    setMessage(null);
  };
  const specimen = [
    ["Tournée", "Déb tour", "Fin tour", "Véhicule", "Employé"],
    [72, 44, 44, 36, 52],
    [64, 44, 44, 36, 60],
    [80, 44, 44, 36, 48],
    [58, 44, 44, 36, 56],
    [70, 44, 44, 36, 40],
  ];
  return (
    <div className="connexion-b">
      <section className="pupitre" aria-labelledby="titre-connexion">
        <p className="marque">
          <span className="marque-mot">ADT</span>
          <span className="marque-sous">Taxi Coop Terrebonne</span>
        </p>
        <h1 id="titre-connexion" className="entree">
          Extraction des bordereaux TCT et OLYMEL
        </h1>
        <p className="pupitre-sous entree" style={{ "--i": 1 } as React.CSSProperties}>
          Importez la photo du document : ADT en tire un tableau que vous
          relisez avant de le sauvegarder.
        </p>
        <figure className="specimen entree" style={{ "--i": 2 } as React.CSSProperties} data-preuve>
          <div className="specimen-feuille" aria-hidden="true">
            <p className="specimen-titre">Bordereau TCT</p>
            <div className="specimen-grille">
              {specimen.map((ligne, i) =>
                ligne.map((c, j) =>
                  i === 0 ? (
                    <span key={`${i}-${j}`} className="specimen-entete">
                      {c}
                    </span>
                  ) : (
                    <span key={`${i}-${j}`} className="specimen-cellule">
                      <i style={{ width: `${c}%` }} />
                    </span>
                  ),
                ),
              )}
            </div>
            <span className="specimen-tampon">Spécimen</span>
          </div>
          <figcaption>
            Un document importé devient un tableau : une ligne par tournée,
            une colonne par champ.
          </figcaption>
        </figure>
      </section>
      <section className="acces" aria-label="Accès à ADT">
        <div className="acces-onglets" role="group" aria-label="Type d’accès">
          <button
            type="button"
            className={mode === "login" ? "actif" : ""}
            aria-pressed={mode === "login"}
            onClick={() => basculer("login")}
          >
            Connexion
          </button>
          <button
            type="button"
            className={mode === "register" ? "actif" : ""}
            aria-pressed={mode === "register"}
            onClick={() => basculer("register")}
          >
            Première visite
          </button>
        </div>
        <h2 className="acces-titre">
          {mode === "login" ? "Reprendre le travail" : "Créer un compte"}
        </h2>
        <p className="acces-intro">
          {mode === "login"
            ? "Connectez-vous avec votre dôme et votre ID employé."
            : "Renseignez vos informations pour accéder à ADT."}
        </p>
        <form
          id="auth-form"
          onSubmit={handleAuth}
          className="fiche-formulaire"
          aria-busy={loading}
        >
          {message && (
            <div
              className={`notice ${message.type}`}
              role={message.type === "error" ? "alert" : "status"}
            >
              <AlertCircle size={18} aria-hidden="true" />
              <span>{message.text}</span>
            </div>
          )}
          <div className="champs champs-cote">
            <div className="champ">
              <label htmlFor="dome">Numéro de dôme</label>
              <input
                id="dome"
                type="text"
                inputMode="numeric"
                autoComplete="username"
                required
                value={dome}
                onChange={(e) => setDome(e.target.value)}
                placeholder="Ex. 405"
              />
            </div>
            <div className="champ">
              <label htmlFor="employee-id">ID employé</label>
              <input
                id="employee-id"
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                required
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                placeholder="Votre identifiant"
              />
            </div>
            {mode === "register" && (
              <>
                <div className="champ">
                  <label htmlFor="full-name">Nom complet</label>
                  <input
                    id="full-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div className="champ">
                  <label htmlFor="real-email">Adresse courriel</label>
                  <input
                    id="real-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="tampon-bouton pleine-largeur"
          >
            {loading ? (
              <Loader2 className="spin" size={18} aria-hidden="true" />
            ) : (
              <LogIn size={18} aria-hidden="true" />
            )}
            {loading
              ? "Veuillez patienter…"
              : mode === "login"
                ? "Accéder à mon espace"
                : "Créer mon compte"}
          </button>
        </form>
        <p className="fiche-note">
          <Lock size={13} aria-hidden="true" /> Accès réservé aux utilisateurs
          disposant d’un compte ADT.
        </p>
      </section>
    </div>
  );
};
export default Auth;
