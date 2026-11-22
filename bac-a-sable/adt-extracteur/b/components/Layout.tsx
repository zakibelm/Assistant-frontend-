import React from "react";
import { BookOpen, FileText, Layers, LogOut, Settings } from "lucide-react";
import { APP_VERSION } from "../constants";
import { supabase } from "../services/supabaseService";

interface LayoutProps {
  children: React.ReactNode;
  activeSection: string;
  setActiveSection: (section: string) => void;
  navigationDisabled?: boolean;
}

// Variante B, « Le carnet » : un dos de carnet sombre à gauche (ordinateur), une barre d'onglets en
// bas de l'écran (téléphone). Les noms accessibles des boutons sont ceux de l'original, mot pour mot.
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
    { id: "dashboard", label: "Vue d’ensemble", court: "Vue d’ensemble", icon: BookOpen },
    { id: "tct", label: "Documents TCT", court: "TCT", icon: FileText },
    { id: "olymel", label: "Assignations Olymel", court: "OLYMEL", icon: Layers },
    { id: "settings", label: "Paramètres", court: "Paramètres", icon: Settings },
  ];
  return (
    <div className="carnet">
      <a className="skip-link" href="#main-content">
        Aller au contenu
      </a>
      <aside className="dos">
        <p className="marque">
          <span className="marque-mot">ADT</span>
          <span className="marque-sous">Taxi Coop Terrebonne</span>
        </p>
        <nav className="dos-nav" aria-label="Navigation principale">
          {items.map((item) => (
            <button
              key={item.id}
              title={item.label}
              aria-label={item.label}
              disabled={navigationDisabled}
              aria-current={activeSection === item.id ? "page" : undefined}
              className={`dos-item ${activeSection === item.id ? "actif" : ""}`}
              onClick={() => setActiveSection(item.id)}
            >
              <item.icon size={18} aria-hidden="true" />
              <span className="dos-long">{item.label}</span>
              <span className="dos-court">{item.court}</span>
            </button>
          ))}
        </nav>
        <div className="dos-bas">
          <p className="poste-nom">
            <strong>{displayName}</strong>
            <span>{domeDisplay}</span>
          </p>
          <button
            className="dos-sortie"
            title="Déconnexion"
            aria-label="Déconnexion"
            disabled={navigationDisabled}
            onClick={() => supabase.auth.signOut()}
          >
            <LogOut size={17} aria-hidden="true" />
            <span className="dos-long">Déconnexion</span>
          </button>
          <p className="dos-version">ADT · v{APP_VERSION}</p>
        </div>
      </aside>
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
};
export default Layout;
