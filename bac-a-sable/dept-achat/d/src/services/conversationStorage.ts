import {
  DEFAULT_ORGANIZATION_FORMATTING,
  type ChatMessage,
  type ConversationThread,
  type OrganizationFormattingConfig,
  type PersistedConversationsEnvelope,
} from '../types/procurement';

export const CONVERSATION_STORAGE_KEY = 'dept_achat.conversations.v1';

let threadSequence = 0;

export function createConversationId(): string {
  threadSequence += 1;
  return `conv-${Date.now()}-${threadSequence}`;
}

export function createEmptyThread(title = 'Nouvelle conversation'): ConversationThread {
  const now = new Date().toISOString();
  return {
    id: createConversationId(),
    title,
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

function isValidChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    (candidate.role === 'user' || candidate.role === 'system') &&
    typeof candidate.content === 'string' &&
    typeof candidate.createdAt === 'string' &&
    Array.isArray(candidate.eligibleAgentIds) &&
    typeof candidate.status === 'string'
  );
}

function isValidThread(value: unknown): value is ConversationThread {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.createdAt === 'string' &&
    typeof candidate.updatedAt === 'string' &&
    Array.isArray(candidate.messages) &&
    candidate.messages.every(isValidChatMessage)
  );
}

export function loadPersistedConversations(): PersistedConversationsEnvelope {
  const fallbackThread = createEmptyThread();
  const fallback: PersistedConversationsEnvelope = {
    schemaVersion: 1,
    storageScope: 'browser_local_prototype_only',
    activeThreadId: fallbackThread.id,
    threads: [fallbackThread],
  };

  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(CONVERSATION_STORAGE_KEY);
    if (!raw) {
      return fallback;
    }

    const parsed = JSON.parse(raw) as Partial<PersistedConversationsEnvelope>;
    if (
      parsed.schemaVersion !== 1 ||
      !Array.isArray(parsed.threads) ||
      parsed.threads.length === 0
    ) {
      return fallback;
    }

    const validThreads = parsed.threads.filter(isValidThread);
    if (validThreads.length === 0) {
      return fallback;
    }

    const activeExists = validThreads.some(
      (t) => t.id === parsed.activeThreadId,
    );

    return {
      schemaVersion: 1,
      storageScope: 'browser_local_prototype_only',
      activeThreadId: activeExists
        ? (parsed.activeThreadId as string)
        : validThreads[0].id,
      threads: validThreads,
    };
  } catch {
    return fallback;
  }
}

export function savePersistedConversations(
  envelope: PersistedConversationsEnvelope,
): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(
      CONVERSATION_STORAGE_KEY,
      JSON.stringify(envelope),
    );
  } catch {
    // Stockage plein ou indisponible : l'état mémoire React reste actif.
  }
}

export function clearPersistedConversations(): PersistedConversationsEnvelope {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(CONVERSATION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  const freshThread = createEmptyThread();
  return {
    schemaVersion: 1,
    storageScope: 'browser_local_prototype_only',
    activeThreadId: freshThread.id,
    threads: [freshThread],
  };
}

export function formatDateTimeFrCA(
  iso: string,
  config: OrganizationFormattingConfig = DEFAULT_ORGANIZATION_FORMATTING,
): string {
  try {
    return new Intl.DateTimeFormat(config.locale, {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: config.timeZone,
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function formatTimeFrCA(
  iso: string,
  config: OrganizationFormattingConfig = DEFAULT_ORGANIZATION_FORMATTING,
): string {
  try {
    return new Intl.DateTimeFormat(config.locale, {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: config.timeZone,
    }).format(new Date(iso));
  } catch {
    return '';
  }
}
