import { ArrowUpRight } from 'lucide-react';
import type { NavSectionId } from '../../types/procurement';

/** Illustrations au trait (décoratives) des cartes d'action, en aplats indigo et lavande. */
function Illustration({ type, inverse = false }: { type: 'demande' | 'devis' | 'commandes'; inverse?: boolean }) {
  const trait = { fill: 'none', stroke: inverse ? '#ffffff' : '#4b33d9', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 120 80" className="h-16 w-24">
      {type === 'demande' && (
        <g>
          <rect x="30" y="10" width="46" height="58" rx="7" fill={inverse ? '#7d66f0' : '#ece8ff'} />
          <rect x="30" y="10" width="46" height="58" rx="7" {...trait} />
          <path d="M40 26h26M40 36h26M40 46h16" {...trait} />
          <circle cx="82" cy="58" r="13" fill={inverse ? '#ffffff' : '#5b3fe8'} />
          <path d="M82 52v12M76 58h12" stroke={inverse ? '#5b3fe8' : '#fff'} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
      {type === 'devis' && (
        <g>
          <rect x="18" y="16" width="38" height="50" rx="6" fill="#ece8ff" />
          <rect x="18" y="16" width="38" height="50" rx="6" {...trait} />
          <rect x="64" y="10" width="38" height="50" rx="6" fill="#fff" />
          <rect x="64" y="10" width="38" height="50" rx="6" {...trait} />
          <path d="M27 50v-10M37 50v-18M47 50v-6M73 44v-14M83 44v-8M93 44v-20" {...trait} />
          <path d="M56 70l8-6" {...trait} />
        </g>
      )}
      {type === 'commandes' && (
        <g>
          <rect x="16" y="22" width="52" height="36" rx="5" fill="#ece8ff" />
          <rect x="16" y="22" width="52" height="36" rx="5" {...trait} />
          <path d="M68 32h16l12 12v14H68z" fill="#fff" />
          <path d="M68 32h16l12 12v14H68z" {...trait} />
          <circle cx="32" cy="62" r="7" fill="#5b3fe8" />
          <circle cx="84" cy="62" r="7" fill="#5b3fe8" />
          <path d="M28 40h22M28 48h14" {...trait} />
        </g>
      )}
    </svg>
  );
}

const CARTES: { id: NavSectionId; type: 'demande' | 'devis' | 'commandes'; titre: string; texte: string }[] = [
  { id: 'orchestrator', type: 'demande', titre: 'Nouvelle demande d’achat', texte: 'Décrire le besoin à l’Assistant IA' },
  { id: 'suppliers', type: 'devis', titre: 'Comparer des devis', texte: 'Fournisseurs & Sourcing' },
  { id: 'orders', type: 'commandes', titre: 'Suivre les commandes', texte: 'Achats & Commandes' },
];

/** Cartes d'action (V26) : chacune mène au module qui fait le travail, rien n'est simulé. */
export function CartesAction({ onNavigate }: { onNavigate: (id: NavSectionId) => void }) {
  return (
    <ul className="defile-x -mx-3 flex snap-x scroll-px-3 gap-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
      {CARTES.map((c, i) => {
        const principale = i === 0;
        return (
          <li key={c.id} className="w-[64vw] max-w-[15rem] shrink-0 snap-start sm:w-auto sm:max-w-none">
            <button
              type="button"
              onClick={() => onNavigate(c.id)}
              className={`souleve pressable anneau group flex h-full w-full flex-col items-start p-4 text-left ${
                principale ? 'rounded-[1.25rem] bg-[var(--color-accent)] shadow-[0_22px_40px_-24px_rgba(75,51,217,0.9)] hover:bg-[var(--color-accent-fort)]' : 'carte'
              }`}
            >
              <span className="flex w-full items-start justify-between">
                <Illustration type={c.type} inverse={principale} />
                <ArrowUpRight className={`h-4 w-4 transition-[translate,color] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${principale ? 'text-white' : 'text-[var(--color-encre-2)] group-hover:text-[var(--color-accent)]'}`} aria-hidden="true" />
              </span>
              <span className={`mt-3 font-display text-[15px] font-semibold leading-snug ${principale ? 'text-white' : 'text-[var(--color-encre)]'}`}>{c.titre}</span>
              <span className={`mt-0.5 text-[12px] ${principale ? 'text-white/90' : 'text-[var(--color-encre-2)]'}`}>{c.texte}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
