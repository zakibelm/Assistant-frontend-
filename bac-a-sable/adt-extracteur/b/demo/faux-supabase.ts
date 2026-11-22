// Faux client Supabase de la démonstration publiée : tout reste dans la page (mémoire), aucune requête.
// Même forme que les appels de services/supabaseService.ts, App.tsx, Auth.tsx et Layout.tsx.
type Rappel = (evenement: string, session: any) => void;

const UTILISATEUR = {
  id: 'ad7e0000-0000-4000-8000-000000000405',
  email: '405@adt.system',
  user_metadata: { full_name: 'Marie-Ève Gauthier', dome: '405', employee_id: 'ADT-2041' },
};
const COMPTES = new Map<string, { motDePasse: string; utilisateur: any }>([[UTILISATEUR.email, { motDePasse: 'ADT-2041', utilisateur: UTILISATEUR }]]);
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function createClient(_adresse: string, _cle: string) {
  let session: any = null;
  const rappels = new Set<Rappel>();
  const annoncer = (evenement: string) => rappels.forEach((r) => r(evenement, session));
  const tables: Record<string, any[]> = { extractions_tct: [], extractions_olymel: [] };
  return {
    auth: {
      async getSession() {
        return { data: { session }, error: null };
      },
      onAuthStateChange(rappel: Rappel) {
        rappels.add(rappel);
        return { data: { subscription: { unsubscribe: () => rappels.delete(rappel) } } };
      },
      async signInWithPassword({ email, password }: { email: string; password: string }) {
        await attendre(350);
        const compte = COMPTES.get(String(email).toLowerCase());
        if (!compte || compte.motDePasse !== password) return { data: { user: null, session: null }, error: { message: 'Invalid login credentials' } };
        session = { access_token: 'demonstration', user: compte.utilisateur };
        annoncer('SIGNED_IN');
        return { data: { user: compte.utilisateur, session }, error: null };
      },
      async signUp({ email, password, options }: any) {
        await attendre(350);
        const cle = String(email).toLowerCase();
        if (COMPTES.has(cle)) return { data: { user: null, session: null }, error: { message: 'User already registered' } };
        const utilisateur = { id: `demo-${COMPTES.size + 1}`, email: cle, user_metadata: options?.data || {} };
        COMPTES.set(cle, { motDePasse: password, utilisateur });
        return { data: { user: utilisateur, session: null }, error: null };
      },
      async signOut() {
        session = null;
        annoncer('SIGNED_OUT');
        return { error: null };
      },
      async getUser() {
        return { data: { user: session?.user ?? null }, error: null };
      },
    },
    from(table: string) {
      return {
        insert(lignes: any[]) {
          return {
            async select() {
              await attendre(450);
              const inserees = [].concat(lignes as any).map((l: any, i: number) => ({ id: (tables[table]?.length ?? 0) + i + 1, ...l }));
              tables[table]?.push(...inserees);
              return { data: inserees, error: null };
            },
          };
        },
      };
    },
  };
}
