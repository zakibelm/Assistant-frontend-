import { useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  Bot,
  Loader2,
  MessageSquarePlus,
  SendHorizontal,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  User,
} from 'lucide-react';
import { SPECIALIZED_AGENTS } from '../data/agents';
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
}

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
}: OrchestratorPageProps) {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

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
      className="v35-orchestrator-height flex w-full flex-col px-4 py-3 sm:px-6 sm:py-4 lg:px-8"
    >
      {/* Conversation toolbar */}
      <div className="v35-glass shrink-0 flex max-h-36 flex-col gap-2.5 overflow-y-auto rounded-2xl border border-indigo-950/10 p-3 shadow-xs sm:max-h-none sm:gap-3 sm:overflow-visible sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
              <span className="font-medium text-slate-900">
                Agents autorisés dans le contexte :
              </span>
              {selectedAgentDetails.length === 0 ? (
                <span className="text-slate-500">
                  Aucun agent sélectionné (sélection facultative)
                </span>
              ) : (
                <span className="font-medium text-indigo-800">
                  {selectedAgentDetails.map((a) => a.name).join(' · ')}
                </span>
              )}
            </div>

            {selectedAgentDetails.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {selectedAgentDetails.map((agent) => (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => onRemoveAgent(agent.id)}
                    title={`Retirer ${agent.name} du contexte`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50/80 px-2 py-0.5 text-xs font-medium text-indigo-900 hover:bg-indigo-100 whitespace-nowrap"
                  >
                    <span>{agent.name}</span>
                    <span aria-hidden="true" className="text-indigo-500">
                      ×
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAgentsSidebar}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-950/10 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <SlidersHorizontal
                className="h-3.5 w-3.5 text-indigo-700"
                aria-hidden="true"
              />
              <span>Configurer les agents</span>
            </button>

            <button
              type="button"
              onClick={handleStartNewConversation}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-950 whitespace-nowrap"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Nouvelle conversation</span>
            </button>

            {hasAnySavedMessages && (
              <button
                type="button"
                onClick={onClearLocalHistory}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Effacer l’historique local</span>
              </button>
            )}
          </div>
        </div>

        {/* Thread switcher when multiple local conversations exist */}
        {threads.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-indigo-950/10 pt-2.5 text-xs">
            <label
              htmlFor="local-thread-selector"
              className="font-medium text-slate-600"
            >
              Conversations locales ({threads.length}) :
            </label>
            <select
              id="local-thread-selector"
              value={activeThread.id}
              onChange={(e) => onSelectThread(e.target.value)}
              className="max-w-xs rounded-lg border border-indigo-950/15 bg-white px-2.5 py-1 text-xs text-slate-800 focus:border-indigo-600 focus:outline-none"
            >
              {threads.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.messages.length} msg · {formatDateTimeFrCA(t.updatedAt)})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Scrollable conversation stream */}
      <div className="my-2 min-h-[5rem] flex-1 overflow-y-auto rounded-2xl border border-indigo-950/10 bg-white/75 p-4 backdrop-blur-md sm:my-4 sm:p-6">
        {activeThread.messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-2xl flex-col justify-center py-4 sm:py-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-950 text-white">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-display text-xl font-semibold text-slate-900 sm:text-2xl">
              Assistant IA / Orchestrateur Dept achat
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Préparez vos demandes d’achats, sélectionnez les agents
              spécialisés éligibles dans le volet de droite, et testez
              l’interface conversationnelle du Lot A.1.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-indigo-950/10 bg-white/90 p-4">
                <p className="text-xs font-semibold text-slate-900">
                  Sauvegarde locale navigateur (prototype)
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Les échanges sont conservés uniquement dans le stockage local
                  de votre navigateur, sans serveur. N’y saisissez aucun secret,
                  document confidentiel ou donnée client réelle.
                </p>
              </div>

              <div className="rounded-xl border border-indigo-950/10 bg-white/90 p-4">
                <p className="text-xs font-semibold text-slate-900">
                  Gouvernance & validation humaine
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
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
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-800">
                      <Bot className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}

                  <div
                    className={`max-w-3xl rounded-2xl border px-4 py-3 text-sm ${
                      isUser
                        ? 'border-indigo-900 bg-slate-900 text-white'
                        : msg.status === 'error'
                          ? 'border-red-200 bg-red-50/90 text-red-950'
                          : 'border-amber-200 bg-amber-50/90 text-slate-900'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs opacity-80">
                      <span className="font-semibold">
                        {isUser ? 'Demande utilisateur' : 'État orchestrateur'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatTimeFrCA(msg.createdAt)}
                      </span>
                      {isUser && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {msg.eligibleAgentIds.length} agent(s) éligible(s)
                          </span>
                        </>
                      )}
                    </div>

                    <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </p>

                    {!isUser && msg.error && (
                      <p className="mt-2 border-t border-black/10 pt-2 text-xs text-slate-700">
                        {msg.error.message}
                      </p>
                    )}
                  </div>

                  {isUser && (
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
                      <User className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}
                </div>
              );
            })}

            {executionStatus === 'loading' && (
              <div className="flex items-center gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs font-medium text-indigo-900">
                <Loader2 className="h-4 w-4" aria-hidden="true" />
                <span>Enregistrement local de la demande en cours...</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Error & unavailability notice + Composer */}
      <div className="shrink-0 space-y-2">
        {inputError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{inputError}</span>
          </div>
        )}

        <form
          onSubmit={handleFormSubmit}
          className="v35-glass rounded-2xl border border-indigo-950/15 p-3 shadow-xs"
        >
          <label htmlFor="orchestrator-message-input" className="sr-only">
            Saisir une demande pour l’orchestrateur Dept achat
          </label>
          <textarea
            id="orchestrator-message-input"
            ref={inputRef}
            rows={2}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (inputError) onClearInputError();
            }}
            onKeyDown={handleKeyDown}
            placeholder="Décrivez un besoin d’achat, une comparaison fournisseur ou une demande de préparation (enregistrement local navigateur uniquement)..."
            className="w-full resize-none bg-transparent px-2 py-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-indigo-950/10 pt-2">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-indigo-700"
                aria-hidden="true"
              />
              <span>
                Sauvegarde navigateur uniquement · Aucun serveur IA connecté
              </span>
            </div>

            <button
              type="submit"
              disabled={executionStatus === 'loading'}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-800 disabled:opacity-60 whitespace-nowrap"
            >
              <SendHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Envoyer la demande</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
