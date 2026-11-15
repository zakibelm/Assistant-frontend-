import { Routes, Route, NavLink } from 'react-router-dom';
import Accueil from './pages/Accueil.jsx';
import ListeDepenses from './pages/ListeDepenses.jsx';
import NouvelleDepense from './pages/NouvelleDepense.jsx';
import DetailDepense from './pages/DetailDepense.jsx';
import PageIntrouvable from './pages/PageIntrouvable.jsx';

export default function App() {
  return (
    <div className="app">
      <header className="entete">
        <div className="logo">💸 Frais+</div>
        <nav className="nav">
          <NavLink to="/" end>Accueil</NavLink>
          <NavLink to="/depenses" end>Dépenses</NavLink>
          <NavLink to="/depenses/nouvelle">Nouvelle dépense</NavLink>
        </nav>
      </header>
      <main className="contenu">
        <Routes>
          <Route path="/" element={<Accueil />} />
          <Route path="/depenses" element={<ListeDepenses />} />
          <Route path="/depenses/nouvelle" element={<NouvelleDepense />} />
          <Route path="/depenses/:id" element={<DetailDepense />} />
          <Route path="*" element={<PageIntrouvable />} />
        </Routes>
      </main>
      <footer className="pied">Fait avec ❤️ par l'équipe Frais+ · © 2026</footer>
    </div>
  );
}
