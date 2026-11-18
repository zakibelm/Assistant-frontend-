import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { LazyMotion, MotionConfig, m } from 'motion/react';
import { AgentsSidebar } from './components/AgentsSidebar';
import { LeftSidebar } from './components/LeftSidebar';
import { TopHeader } from './components/TopHeader';
import { animationsEnabled } from './components/motion/motionPrefs';
import { EASE, gsap } from './components/motion/vie';
// Motion : composants légers (m.*) dans le paquet initial, fonctions d'animation chargées à part.
import { chargerFonctionsMotion, useFonctionsMotionPretes } from './components/motion/chargementMotion';


import {
  ALL_AGENT_IDS,
  buildExcludedAgentIds,
} from './data/agents';
import { NAVIGATION_ITEMS } from './data/navigation';
import { FinancialDashboardPage } from './pages/FinancialDashboardPage';
import { ModulePlaceholderPage } from './pages/ModulePlaceholderPage';
import { OrchestratorPage } from './pages/OrchestratorPage';
import {
  clearPersistedConversations,
  createEmptyThread,
  loadPersistedConversations,
  savePersistedConversations,
} from './services/conversationStorage';
import type { AuthUser } from './services/authClient';
import { createDefaultOrchestratorTransport } from './services/orchestratorTransport';
import type {
  AgentId,
  ChatMessage,
  ExecutionStatus,
  NavSectionId,
  OrchestratorTransport,
  PersistedConversationsEnvelope,
} from './types/procurement';

interface AppProps {
  transport?: OrchestratorTransport;
  currentUser?: AuthUser;
  onLogout?: () => void;
}

function getIsDesktopViewport(): boolean {
  if (typeof window === 'undefined') return true;
  return window.innerWidth >= 1024;
}

function getInitialSectionFromPath(): NavSectionId {
  if (typeof window === 'undefined') return 'orchestrator';
  const normalized = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  if (normalized === '/finance' || normalized === '/tableau-de-bord') {
    return 'dashboard';
  }
  return 'orchestrator';
}

export default function App({
  transport = createDefaultOrchestratorTransport(),
  currentUser,
  onLogout,
}: AppProps) {
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(
    getIsDesktopViewport,
  );
  const [activeSection, setActiveSection] = useState<NavSectionId>(
    getInitialSectionFromPath,
  );

  const [leftSidebarOpen, setLeftSidebarOpen] = useState<boolean>(
    getIsDesktopViewport,
  );
  const [rightSidebarOpen, setRightSidebarOpen] = useState<boolean>(
    getIsDesktopViewport,
  );

  const [selectedAgentIds, setSelectedAgentIds] = useState<AgentId[]>([
    'reach',
    'rag_documents',
    'comparateur',
  ]);

  const [conversationState, setConversationState] =
    useState<PersistedConversationsEnvelope>(() => loadPersistedConversations());

  const [executionStatus, setExecutionStatus] =
    useState<ExecutionStatus>('idle');
  const [inputError, setInputError] = useState<string | null>(null);

  const leftToggleRef = useRef<HTMLButtonElement | null>(null);
  const rightToggleRef = useRef<HTMLButtonElement | null>(null);

  const colonneRef = useRef<HTMLDivElement | null>(null);
  const gaucheColonne = useRef<number | null>(null);
  // Au premier affichage, l'entrée de l'écran est chorégraphiée par useVieEcran (titre, blocs) :
  // la zone principale n'ajoute son fondu qu'aux changements de section suivants.
  const premierEcran = useRef(true);
  const motionPret = useFonctionsMotionPretes();
  useEffect(() => {
    premierEcran.current = false;
  }, []);
  const etaitBureau = useRef<boolean>(getIsDesktopViewport());

  useEffect(() => {
    const handleResize = () => {
      const bureau = window.innerWidth >= 1024;
      // En passant sous 1024 px (tablette qu'on tourne), les volets ouverts en bureau se ferment :
      // sinon ils s'ouvriraient ensemble en dialogues modaux superposés.
      if (etaitBureau.current && !bureau) {
        setLeftSidebarOpen(false);
        setRightSidebarOpen(false);
      }
      etaitBureau.current = bureau;
      setIsDesktopViewport(bureau);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Volets en bureau : la mise en page change en une fois, la colonne centrale se recale en
  // transform (translateX), jamais en animant sa largeur.
  useLayoutEffect(() => {
    const colonne = colonneRef.current;
    if (!colonne) return;
    const gauche = colonne.getBoundingClientRect().left;
    const avant = gaucheColonne.current;
    gaucheColonne.current = gauche;
    if (avant === null || !isDesktopViewport || !animationsEnabled()) return;
    const ecart = avant - gauche;
    if (Math.abs(ecart) > 1) {
      gsap.fromTo(colonne, { x: ecart }, { x: 0, duration: 0.32, ease: EASE, clearProps: 'transform' });
    }
  }, [leftSidebarOpen, rightSidebarOpen, isDesktopViewport]);

  useEffect(() => {
    savePersistedConversations(conversationState);
  }, [conversationState]);

  const activeThread = useMemo(
    () =>
      conversationState.threads.find(
        (t) => t.id === conversationState.activeThreadId,
      ) ?? conversationState.threads[0],
    [conversationState],
  );

  const currentNavItem =
    NAVIGATION_ITEMS.find((item) => item.id === activeSection) ??
    NAVIGATION_ITEMS[1];

  const handleToggleAgent = (agentId: AgentId) => {
    setSelectedAgentIds((prev) =>
      prev.includes(agentId)
        ? prev.filter((id) => id !== agentId)
        : [...prev, agentId],
    );
  };

  const handleNewConversation = () => {
    const nextThread = createEmptyThread(
      `Conversation ${conversationState.threads.length + 1}`,
    );
    setConversationState((prev) => ({
      ...prev,
      activeThreadId: nextThread.id,
      threads: [nextThread, ...prev.threads],
    }));
    setExecutionStatus('idle');
    setInputError(null);
  };

  const handleSelectThread = (threadId: string) => {
    setConversationState((prev) => ({
      ...prev,
      activeThreadId: threadId,
    }));
    setInputError(null);
  };

  const handleClearLocalHistory = () => {
    const resetEnvelope = clearPersistedConversations();
    setConversationState(resetEnvelope);
    setExecutionStatus('idle');
    setInputError(null);
  };

  const handleSendMessage = async (rawMessage: string) => {
    const trimmed = rawMessage.trim();
    if (!trimmed) {
      setInputError('Veuillez saisir une demande avant d’envoyer un message.');
      setExecutionStatus('error');
      return;
    }

    setInputError(null);
    setExecutionStatus('loading');

    const now = new Date().toISOString();
    const eligibleSnapshot = [...selectedAgentIds];
    const excludedSnapshot = buildExcludedAgentIds(eligibleSnapshot);
    const targetThreadId = activeThread.id;

    const userMessage: ChatMessage = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: now,
      eligibleAgentIds: eligibleSnapshot,
      excludedAgentIds: excludedSnapshot,
      status: 'completed',
    };

    setConversationState((prev) => ({
      ...prev,
      threads: prev.threads.map((thread) =>
        thread.id === targetThreadId
          ? {
              ...thread,
              title:
                thread.messages.length === 0
                  ? trimmed.slice(0, 42)
                  : thread.title,
              updatedAt: now,
              messages: [...thread.messages, userMessage],
            }
          : thread,
      ),
    }));

    try {
      const response = await transport.submitRequest({
        conversationId: targetThreadId,
        message: trimmed,
        eligibleAgentIds: eligibleSnapshot,
        excludedAgentIds: excludedSnapshot,
        createdAt: now,
        contextPage: 'orchestrator',
      });

      const responseTime = new Date().toISOString();
      const systemNotice: ChatMessage = {
        id: response.requestId,
        role: 'system',
        content: response.notice,
        createdAt: responseTime,
        eligibleAgentIds: eligibleSnapshot,
        excludedAgentIds: excludedSnapshot,
        status: response.status,
        error: response.error,
      };

      setConversationState((prev) => ({
        ...prev,
        threads: prev.threads.map((thread) =>
          thread.id === targetThreadId
            ? {
                ...thread,
                updatedAt: responseTime,
                messages: [...thread.messages, systemNotice],
              }
            : thread,
        ),
      }));
      setExecutionStatus(response.status);
    } catch {
      const errorTime = new Date().toISOString();
      const errorNotice: ChatMessage = {
        id: `msg-err-${Date.now()}`,
        role: 'system',
        content:
          'Impossible de contacter le service orchestrateur. Aucun agent n’a été exécuté.',
        createdAt: errorTime,
        eligibleAgentIds: eligibleSnapshot,
        excludedAgentIds: excludedSnapshot,
        status: 'error',
        error: {
          code: 'PROVIDER_UNAVAILABLE',
          message: 'Service backend non disponible dans ce prototype frontend.',
        },
      };

      setConversationState((prev) => ({
        ...prev,
        threads: prev.threads.map((thread) =>
          thread.id === targetThreadId
            ? {
                ...thread,
                updatedAt: errorTime,
                messages: [...thread.messages, errorNotice],
              }
            : thread,
        ),
      }));
      setExecutionStatus('error');
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={chargerFonctionsMotion}>
        <a href="#contenu" className="lien-evitement anneau">
          Aller au contenu
        </a>
        <div className="fond-app viewport-shell flex w-full overflow-x-clip text-[var(--color-encre)]">
          <LeftSidebar
            isOpen={leftSidebarOpen}
            isDesktopViewport={isDesktopViewport}
            activeSection={activeSection}
            onSelectSection={setActiveSection}
            onCloseMobile={() => setLeftSidebarOpen(false)}
            returnFocusRef={leftToggleRef}
          />

          <div ref={colonneRef} className="flex min-w-0 flex-1 flex-col">
            <TopHeader
              sectionTitle={currentNavItem.label}
              activeSection={activeSection}
              leftSidebarOpen={leftSidebarOpen}
              rightSidebarOpen={rightSidebarOpen}
              selectedAgentsCount={selectedAgentIds.length}
              leftToggleRef={leftToggleRef}
              rightToggleRef={rightToggleRef}
              onToggleLeftSidebar={() => setLeftSidebarOpen((open) => !open)}
              onToggleRightSidebar={() => setRightSidebarOpen((open) => !open)}
              currentUser={currentUser}
              onLogout={onLogout}
              onSelectSection={setActiveSection}
            />

            <m.main
              key={activeSection}
              id="contenu"
              tabIndex={-1}
              initial={premierEcran.current || !motionPret ? false : { opacity: 0.4, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="min-h-0 min-w-0 flex-1 focus:outline-none"
            >
              {activeSection === 'orchestrator' ? (
                <OrchestratorPage
                  threads={conversationState.threads}
                  activeThread={activeThread}
                  selectedAgentIds={selectedAgentIds}
                  executionStatus={executionStatus}
                  inputError={inputError}
                  onClearInputError={() => setInputError(null)}
                  onOpenAgentsSidebar={() => setRightSidebarOpen(true)}
                  onRemoveAgent={handleToggleAgent}
                  onSelectThread={handleSelectThread}
                  onNewConversation={handleNewConversation}
                  onClearLocalHistory={handleClearLocalHistory}
                  onSendMessage={handleSendMessage}
                  nomUtilisateur={currentUser?.displayName}
                />
              ) : activeSection === 'dashboard' ? (
                <FinancialDashboardPage nomUtilisateur={currentUser?.displayName} onNavigate={setActiveSection} />
              ) : (
                <ModulePlaceholderPage
                  sectionId={activeSection}
                  onOpenOrchestrator={() => setActiveSection('orchestrator')}
                />
              )}
            </m.main>
          </div>

          {activeSection === 'orchestrator' && (
            <AgentsSidebar
              isOpen={rightSidebarOpen}
              isDesktopViewport={isDesktopViewport}
              selectedAgentIds={selectedAgentIds}
              onToggleAgent={handleToggleAgent}
              onSelectAll={() => setSelectedAgentIds(ALL_AGENT_IDS)}
              onClearAll={() => setSelectedAgentIds([])}
              onClose={() => setRightSidebarOpen(false)}
              returnFocusRef={rightToggleRef}
            />
          )}
        </div>
      </LazyMotion>
    </MotionConfig>
  );
}
