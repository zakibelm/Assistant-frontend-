import { PlugZap } from 'lucide-react';

interface OfflineNoticeProps {
  /** Nom du module qui alimentera cette zone. */
  module: string;
  compact?: boolean;
  dark?: boolean;
}

/**
 * Zone sans source de données : on l'affiche comme telle, sans valeur inventée.
 * Distinct de « Aucune donnée » (module connecté mais vide) et de « Démonstration » (jeu de test).
 */
export function OfflineNotice({ module, compact, dark }: OfflineNoticeProps) {
  return (
    <div
      className={`flex items-center justify-center gap-2 rounded-xl border border-dashed text-center ${
        compact ? 'px-3 py-3 text-[13px]' : 'px-4 py-6 text-sm'
      } ${
        dark
          ? 'border-white/25 text-[var(--color-sur-indigo)]'
          : 'border-[var(--color-encre)]/20 text-[var(--color-encre-2)]'
      }`}
    >
      <PlugZap className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        <strong className="font-semibold">Non connecté</strong> · alimenté par le
        module {module}
      </span>
    </div>
  );
}
