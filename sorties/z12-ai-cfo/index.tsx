import React from 'react';
import ReactDOM from 'react-dom/client';
// Styles dans l'ordre de la cascade : polices, jetons et base, feuille historique, coque, écrans.
import './src/atelier/fonts.css';
import './src/atelier/base.css';
import './src/atelier/historique.css';
import './src/atelier/app.css';
import './src/atelier/variante.css';
import App from './App';
import { appliquerTheme, themeSombreInitial } from './src/atelier/theme';

// Thème appliqué avant le premier rendu (aucun flash) : choix mémorisé, sinon préférence du système.
appliquerTheme(themeSombreInitial());

class ErrorBoundary extends React.Component<{children: React.ReactNode}, {error: string | null}> {
  constructor(props: any) { super(props); this.state = { error: null }; }
  componentDidCatch(error: Error) { console.error('App Error:', error); this.setState({ error: error.message + '\n' + error.stack?.substring(0, 600) }); }
  static getDerivedStateFromError(error: Error) { return { error: error.message }; }
  render() {
    if (this.state.error) {
      return <div style={{color:'red',padding:'20px',fontFamily:'monospace',background:'#111',minHeight:'100vh',whiteSpace:'pre-wrap'}}>
        <h2 style={{color:'#ff6b6b'}}>⚠️ Z12 CFO Suite — Erreur de démarrage</h2>
        <pre style={{fontSize:12,opacity:0.8}}>{this.state.error}</pre>
        <button onClick={()=>window.location.reload()} style={{marginTop:20,padding:'8px 20px',cursor:'pointer'}}>Recharger</button>
      </div>;
    }
    return this.props.children;
  }
}

// La coquille statique d'index.html (marque et titre) est d'abord peinte, puis React la remplace.
// Le montage attend que le navigateur signale l'affichage de son titre (entrée « largest-contentful-paint »),
// au plus 400 ms ; navigateurs sans cette mesure : 250 ms. Filet de sécurité : 1 s (onglet en arrière-plan).
let monte = false;
function monter() {
  if (monte) return;
  monte = true;
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
function apresPeintureCoquille(suite: () => void) {
  let fait = false;
  const une = () => { if (!fait) { fait = true; requestAnimationFrame(suite); } };
  try {
    if (PerformanceObserver.supportedEntryTypes?.includes('largest-contentful-paint')) {
      const obs = new PerformanceObserver((liste) => {
        if (liste.getEntries().some((e: any) => e.element?.closest?.('.coquille'))) { obs.disconnect(); une(); }
      });
      obs.observe({ type: 'largest-contentful-paint', buffered: true });
      setTimeout(() => { obs.disconnect(); une(); }, 400);
      return;
    }
  } catch { /* mesure indisponible */ }
  setTimeout(une, 250);
}
apresPeintureCoquille(monter);
setTimeout(monter, 1000);
