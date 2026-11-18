import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  AlertCircle,
  Bot,
  Clock3,
  MessageSquarePlus,
  SendHorizontal,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { SPECIALIZED_AGENTS } from '../data/agents';
import { NAVIGATION_ITEMS } from '../data/navigation';
import { animationsEnabled } from '../components/motion/motionPrefs';
import type { Flip as PluginFlip } from 'gsap/Flip';
import { chargerFlip, EASE, gsap } from '../components/motion/vie';
import { formatDateTimeFrCA, formatTimeFrCA } from '../services/conversationStorage';
import type {
  AgentId,
  ConversationThread,
  ExecutionStatus,
} from '../types/procurement';

interface OrchestratorPageProps {
  threads: ConversationThread[];
  activeThread: ConversationThread;
  selectedAgentIds: AgentId[];
  executionStatus: ExecutionStatus;
  inputError: string | null;
  onClearInputError: () => void;
  onOpenAgentsSidebar: () => void;
  onRemoveAgent: (agentId: AgentId) => void;
  onSelectThread: (threadId: string) => void;
  onNewConversation: () => void;
  onClearLocalHistory: () => void;
  onSendMessage: (message: string) => Promise<void>;
  nomUtilisateur?: string;
}

const STATUT_ASSISTANT = NAVIGATION_ITEMS.find((n) => n.id === 'orchestrator')?.statusText ?? '';

const BOUTON =
  'pressable anneau cible inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap';

export function OrchestratorPage({
  threads,
  activeThread,
  selectedAgentIds,
  executionStatus,
  inputError,
  onClearInputError,
  onOpenAgentsSidebar,
  onRemoveAgent,
  onSelectThread,
  onNewConversation,
  onClearLocalHistory,
  onSendMessage,
  nomUtilisateur,
}: OrchestratorPageProps) {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const etiquettesRef = useRef<HTMLDivElement | null>(null);
  const filRef = useRef<HTMLDivElement | null>(null);
  const etatEtiquettes = useRef<ReturnType<typeof PluginFlip.getState> | null>(null);
  const flipRef = useRef<typeof PluginFlip | null>(null);
  const nbMessages = useRef(activeThread.messages.length);

  const selectedAgentDetails = useMemo(
    () =>
      SPECIALIZED_AGENTS.filter((agent) =>
        selectedAgentIds.includes(agent.id),
      ),
    [selectedAgentIds],
  );

  const hasAnySavedMessages = useMemo(
    () => threads.some((t) => t.messages.length > 0) || threads.length > 1,
    [threads],
  );

  // Les étiquettes d'agents se recalent (Flip) quand on en retire ou en ajoute une.
  useLayoutEffect(() => {
    const zone = etiquettesRef.current;
    const avant = etatEtiquettes.current;
    const Flip = flipRef.current;
    if (zone && avant && Flip && animationsEnabled()) {
      Flip.from(avant, {
        targets: zone.querySelectorAll('[data-flip-id]'),
        duration: 0.32,
        ease: EASE,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.24, ease: EASE }),
      });
    }
    etatEtiquettes.current = zone && Flip ? Flip.getState(zone.querySelectorAll('[data-flip-id]')) : null;
  }, [selectedAgentIds]);

  // Flip n'est utile qu'après un changement d'agents : chargé à la demande, puis état initial relevé.
  useEffect(() => {
    if (!animationsEnabled()) return undefined;
    let annule = false;
    chargerFlip().then((Flip) => {
      if (annule) return;
      flipRef.current = Flip;
      const zone = etiquettesRef.current;
      if (zone) etatEtiquettes.current = Flip.getState(zone.querySelectorAll('[data-flip-id]'));
    });
    return () => {
      annule = true;
    };
  }, []);

  // Le dernier message arrive en glissant : le regard va à ce qui vient de changer.
  useLayoutEffect(() => {
    const fil = filRef.current;
    const n = activeThread.messages.length;
    if (fil && n > 0) fil.scrollTop = fil.scrollHeight;
    if (fil && n > nbMessages.current && animationsEnabled()) {
      const tous = fil.querySelectorAll('[data-message]');
      const dernier = tous[tous.length - 1];
      if (dernier) gsap.from(dernier, { y: 12, opacity: 0.35, duration: 0.36, ease: EASE, clearProps: 'transform,opacity' });
    }
    nbMessages.current = n;
  }, [activeThread.id, activeThread.messages.length]);

  const submitCurrentDraft = async () => {
    const content = draft;
    if (content.trim()) {
      setDraft('');
    }
    await onSendMessage(content);
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitCurrentDraft();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submitCurrentDraft();
    }
  };

  const handleStartNewConversation = () => {
    onNewConversation();
    setDraft('');
    inputRef.current?.focus();
  };

  return (
    <div
      data-testid="orchestrator-workspace"
      className="hauteur-assistant flex w-full flex-col gap-3 px-3 py-3 sm:px-6 sm:py-4 lg:px-8"
    >
      {/* Saisie */}
      <div className="shrink-0 space-y-2">
        {inputError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-[var(--color-negatif)]/25 bg-[var(--color-negatif-doux)] px-3.5 py-2 text-[13px] font-semibold text-[var(--color-negatif)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{inputError}</span>
          </div>
        )}

        <form
          onSubmit={handleFormSubmit}
          className="panneau-nuit p-3 transition-[box-shadow] duration-150 focus-within:shadow-[0_0_0_2px_var(--color-sur-indigo)] sm:p-5"
        >
          <label htmlFor="orchestrator-message-input" className="block px-2 pb-1 font-display text-[17px] font-semibold text-white sm:text-[20px]">
            Bonjour, {nomUtilisateur || 'bienvenue'}. Que réglez-vous aujourd’hui ?
            <span className="sr-only"> Saisir une demande pour l’orchestrateur Dept achat</span>
          </label>
          <textarea
            id="orchestrator-message-input"
            ref={inputRef}
            rows={3}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (inputError) onClearInputError();
            }}
            onKeyDown={handleKeyDown}
            placeholder="Décrivez un besoin d’achat, une comparaison fournisseur ou une demande de préparation (enregistrement local navigateur uniquement)…"
            className="w-full resize-none bg-transparent px-2 py-1 text-[15px] text-white placeholder:text-[var(--color-sur-sombre-2)] focus:outline-none"
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-2">
            <div className="flex items-center gap-2 text-xs text-[var(--color-sur-sombre-2)]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--color-positif-sur-sombre)]" aria-hidden="true" />
              <span>Sauvegarde navigateur uniquement · Aucun serveur IA connecté</span>
            </div>

            <button
              type="submit"
              disabled={executionStatus === 'loading'}
              className={`${BOUTON} btn-action ml-auto px-4 disabled:opacity-60`}
            >
              <SendHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Envoyer la demande</span>
            </button>
          </div>
        </form>
      </div>
      {/* Contexte : titre permanent, agents en contexte sur une seule ligne, actions */}
      <section aria-labelledby="titre-assistant" className="shrink-0 px-1 pt-1">
        <div className="relative flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
                        <h1 id="titre-assistant" className="font-display text-[22px] font-bold leading-tight text-[var(--color-encre)] sm:text-[28px]">
              Assistant IA / Orchestrateur
            </h1>
            <p className="mt-0.5 text-[13px] text-[var(--color-encre-2)]">{STATUT_ASSISTANT}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenAgentsSidebar}
              aria-label="Configurer les agents"
              className={`${BOUTON} border border-[var(--color-filet)] bg-[var(--color-surface)] text-[var(--color-encre)] hover:bg-[var(--color-lavande)]`}
            >
              <SlidersHorizontal className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
              <span className="sm:hidden">Agents</span>
              <span className="hidden sm:inline">Configurer les agents</span>
            </button>
            <button
              type="button"
              onClick={handleStartNewConversation}
              aria-label="Nouvelle conversation"
              className={`${BOUTON} btn-action`}
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              <span className="sm:hidden">Nouvelle</span>
              <span className="hidden sm:inline">Nouvelle conversation</span>
            </button>
            {hasAnySavedMessages && (
              <button
                type="button"
                onClick={onClearLocalHistory}
                aria-label="Effacer l’historique local"
                className={`${BOUTON} border border-[var(--color-negatif)]/30 bg-[var(--color-surface)] text-[var(--color-negatif)] hover:bg-[var(--color-negatif-doux)]`}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span className="sm:hidden">Effacer</span>
                <span className="hidden sm:inline">Effacer l’historique local</span>
              </button>
            )}
          </div>
        </div>

        <div className="relative mt-3 flex items-center gap-2 border-t border-[var(--color-encre)]/10 pt-3">
          <span className="shrink-0 text-[13px] font-semibold text-[var(--color-encre)]">Agents en contexte</span>
          <div
            ref={etiquettesRef}
            className="-my-1 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1"
          >
            {selectedAgentDetails.length === 0 ? (
              <span className="text-[13px] text-[var(--color-encre-2)]">
                Aucun agent sélectionné (sélection facultative)
              </span>
            ) : (
              selectedAgentDetails.map((agent) => (
                <button
                  key={agent.id}
                  data-flip-id={agent.id}
                  type="button"
                  onClick={() => onRemoveAgent(agent.id)}
                  aria-label={`Retirer ${agent.name} du contexte`}
                  className="pressable anneau cible inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-[var(--color-filet)] bg-white py-1 pl-3 pr-2 text-[13px] font-semibold text-[var(--color-accent-fort)] hover:bg-[var(--color-lavande-pale)] whitespace-nowrap"
                >
                  <span>{agent.name}</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ))
            )}
          </div>
        </div>

        {threads.length > 1 && (
          <div className="relative mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--color-encre)]/10 pt-3 text-[13px]">
            <label htmlFor="local-thread-selector" className="font-semibold text-[var(--color-encre)]">
              Conversations locales ({threads.length}) :
            </label>
            <select
              id="local-thread-selector"
              value={activeThread.id}
              onChange={(e) => onSelectThread(e.target.value)}
              className="anneau cible min-h-9 max-w-full min-w-0 flex-1 rounded-xl border border-[var(--color-filet)] bg-[var(--color-surface)] px-3 text-[13px] text-[var(--color-encre)] sm:max-w-sm sm:flex-none"
            >
              {threads.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.messages.length} msg · {formatDateTimeFrCA(t.updatedAt)})
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {/* Fil de la conversation : les réponses sont annoncées aux lecteurs d'écran */}
      <div
        ref={filRef}
        role="log"
        aria-live="polite"
        aria-label="Conversation en cours"
        data-preuve
        className="carte min-h-[6rem] flex-1 overflow-y-auto p-4 sm:p-6"
      >
        {activeThread.messages.length === 0 ? (
          <div className="mx-auto flex min-h-full max-w-2xl flex-col justify-center py-2 sm:py-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-accent)] text-white">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-[var(--color-encre)] sm:text-2xl">
              Assistant IA / Orchestrateur Dept achat
            </h2>
            <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[var(--color-encre-2)]">
              Préparez vos demandes d’achats, sélectionnez les agents
              spécialisés éligibles dans le volet de droite, et testez
              l’interface conversationnelle du Lot A.1.
            </p>
            <p className="mt-2 max-w-[60ch] text-[13px] leading-relaxed text-[var(--color-encre-2)] sm:hidden">
              Sauvegarde locale navigateur (prototype) : n’y saisissez aucun secret,
              document confidentiel ou donnée client réelle. L’orchestrateur serveur n’est pas encore connecté.
            </p>

            <div className="mt-5 hidden grid-cols-1 gap-3 sm:grid sm:grid-cols-2">
              <div className="rounded-xl bg-[var(--color-fond)] p-4">
                <p className="text-[13px] font-semibold text-[var(--color-encre)]">
                  Sauvegarde locale navigateur (prototype)
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-encre-2)]">
                  Les échanges sont conservés uniquement dans le stockage local
                  de votre navigateur, sans serveur. N’y saisissez aucun secret,
                  document confidentiel ou donnée client réelle.
                </p>
              </div>

              <div className="rounded-xl bg-[var(--color-fond)] p-4">
                <p className="text-[13px] font-semibold text-[var(--color-encre)]">
                  Gouvernance & validation humaine
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-encre-2)]">
                  L’orchestrateur serveur (OmniRoute / OpenRouter et moteur
                  privé local) n’est pas encore connecté. Toute validation
                  future exigera une approbation humaine.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {activeThread.messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  data-message
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-traitement-doux)] text-[var(--color-traitement)]">
                      <Bot className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}

                  <div
                    className={`max-w-3xl rounded-2xl px-4 py-3 text-sm ${
                      isUser
                        ? 'rounded-br-md bg-[var(--color-accent)] text-white'
                        : msg.status === 'error'
                          ? 'rounded-bl-md border border-[var(--color-negatif)]/25 bg-[var(--color-negatif-doux)] text-[var(--color-encre)]'
                          : 'rounded-bl-md border border-[var(--color-traitement-point)]/30 bg-[var(--color-traitement-doux)] text-[var(--color-encre)]'
                    }`}
                  >
                    <div className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs ${isUser ? 'text-white/90' : 'text-[var(--color-encre-2)]'}`}>
                      <span className="font-semibold">
                        {isUser ? 'Demande utilisateur' : 'État orchestrateur'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="chiffres">{formatTimeFrCA(msg.createdAt)}</span>
                      {isUser && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="chiffres">
                            {msg.eligibleAgentIds.length} agent(s) éligible(s)
                          </span>
                        </>
                      )}
                    </div>

                    <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </p>

                    {!isUser && msg.error && (
                      <p className="mt-2 border-t border-black/10 pt-2 text-[13px] text-[var(--color-encre-2)]">
                        {msg.error.message}
                      </p>
                    )}
                  </div>

                  {isUser && (
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-encre)] text-white">
                      <User className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}
                </div>
              );
            })}

            {executionStatus === 'loading' && (
              <div className="flex items-center gap-2.5 rounded-xl bg-[var(--color-lavande)] px-4 py-3 text-[13px] font-medium text-[var(--color-accent-fort)]">
                <Clock3 className="h-4 w-4" aria-hidden="true" />
                <span>Enregistrement local de la demande en cours…</span>
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
