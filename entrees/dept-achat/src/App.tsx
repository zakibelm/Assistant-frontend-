import { useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { AgentsSidebar } from './components/AgentsSidebar';
import { LeftSidebar } from './components/LeftSidebar';
import { TopHeader } from './components/TopHeader';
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

  useEffect(() => {
    const handleResize = () => {
      setIsDesktopViewport(window.innerWidth >= 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
      <div className="v35-canvas-bg v35-viewport-shell flex w-full text-slate-900">
        <LeftSidebar
          isOpen={leftSidebarOpen}
          isDesktopViewport={isDesktopViewport}
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          onCloseMobile={() => setLeftSidebarOpen(false)}
          returnFocusRef={leftToggleRef}
        />

        <div className="flex min-w-0 flex-1 flex-col">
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
          />

          <motion.main
            key={activeSection}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-0 min-w-0 flex-1"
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
              />
            ) : activeSection === 'dashboard' ? (
              <FinancialDashboardPage />
            ) : (
              <ModulePlaceholderPage
                sectionId={activeSection}
                onOpenOrchestrator={() => setActiveSection('orchestrator')}
              />
            )}
          </motion.main>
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
    </MotionConfig>
  );
}
