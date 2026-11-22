import React from "react";
import { LogOut } from "lucide-react";
import { supabase } from "../services/supabaseService";

interface LayoutProps {
  children: React.ReactNode;
  activeSection: string;
  setActiveSection: (section: string) => void;
  navigationDisabled?: boolean;
}

// Variante A, « Le registre » : un en-tête de document (mot-symbole ADT, poste) et des onglets de
// classeur. Les noms accessibles des boutons de navigation sont ceux de l'original, mot pour mot.
const Layout: React.FC<LayoutProps> = ({
  children,
  activeSection,
  setActiveSection,
  navigationDisabled = false,
}) => {
  const [user, setUser] = React.useState<any>(null);
  React.useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user));
  }, []);
  const displayName =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Utilisateur";
  const domeDisplay = user?.user_metadata?.dome
    ? `Dôme ${user.user_metadata.dome}`
    : "Membre ADT";
  const items = [
    { id: "dashboard", label: "Vue d’ensemble", court: "Vue d’ensemble" },
    { id: "tct", label: "Documents TCT", court: "Documents TCT" },
    { id: "olymel", label: "Assignations Olymel", court: "Assignations Olymel" },
    { id: "settings", label: "Paramètres", court: "Paramètres" },
  ];
  return (
    <div className="registre">
      <a className="skip-link" href="#main-content">
        Aller au contenu
      </a>
      <header className="entete">
        <div className="entete-ligne">
          <p className="marque">
            <span className="marque-mot">ADT</span>
            <span className="marque-sous">Taxi Coop Terrebonne · bordereaux</span>
          </p>
          <div className="poste">
            <span className="poste-nom">
              <strong>{displayName}</strong>
              <span>{domeDisplay}</span>
            </span>
            <button
              className="bouton-discret"
              title="Déconnexion"
              aria-label="Déconnexion"
              disabled={navigationDisabled}
              onClick={() => supabase.auth.signOut()}
            >
              <LogOut size={17} aria-hidden="true" />
              <span className="masque-mobile">Déconnexion</span>
            </button>
          </div>
        </div>
        <nav className="onglets" aria-label="Navigation principale">
          {items.map((item) => (
            <button
              key={item.id}
              title={item.label}
              aria-label={item.label}
              disabled={navigationDisabled}
              aria-current={activeSection === item.id ? "page" : undefined}
              className={`onglet ${activeSection === item.id ? "actif" : ""}`}
              onClick={() => setActiveSection(item.id)}
            >
              {item.court}
            </button>
          ))}
        </nav>
      </header>
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
};
export default Layout;
