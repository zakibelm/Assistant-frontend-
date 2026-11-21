// Portraits des spécialistes (option 1A validée) : fichiers d'origine public/team-member-*.jpg réattribués
// par cohérence, recadrés sans l'anneau néon incrusté (option 2A), en WebP 96 / 192 / 236 px.
// Sophie Mercier (TaxAgent) n'a pas encore de portrait : monogramme dans le même cadre.
const fichiers = import.meta.glob("./img/*Agent-*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

export const SOURCE_PORTRAIT: Record<string, number> = {
  AuditAgent: 2, FinancialAgent: 1, OCRAgent: 7, SubventionsAgent: 9,
  CashFlowAgent: 3, ComplianceAgent: 4, InvestmentAgent: 6, VeilleAgent: 8,
};

export function srcsetPortrait(agentId: string): { src: string; srcSet: string } | null {
  if (!(agentId in SOURCE_PORTRAIT)) return null;
  const u = (t: number) => fichiers[`./img/${agentId}-${t}.webp`];
  if (!u(96)) return null;
  return { src: u(96), srcSet: `${u(96)} 96w, ${u(192)} 192w, ${u(236)} 236w` };
}
