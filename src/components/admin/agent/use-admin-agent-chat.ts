"use client";

import React from "react";
import {
  AbstractChat,
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  type ChatInit,
  type ChatState,
  type ChatStatus,
  type UIMessage,
} from "ai";

/** Route Handler the chat posts to. It keeps the Sanity token on the server. */
export const ADMIN_AGENT_API = "/api/admin/agent";

/**
 * Minimal React store for the AI SDK's `AbstractChat`.
 *
 * `@ai-sdk/react` is not a dependency of this repo, so this class gives
 * `AbstractChat` somewhere to keep its state and lets React subscribe to it
 * through `useSyncExternalStore`. Every change produces a new `messages`
 * array so React sees a fresh snapshot.
 */
class AdminChatState implements ChatState<UIMessage> {
  status: ChatStatus = "ready";
  error: Error | undefined = undefined;
  private _messages: UIMessage[];
  private listeners = new Set<() => void>();

  constructor(initialMessages: UIMessage[] = []) {
    this._messages = initialMessages;
  }

  get messages(): UIMessage[] {
    return this._messages;
  }

  set messages(next: UIMessage[]) {
    this._messages = [...next];
    this.emit();
  }

  pushMessage = (message: UIMessage) => {
    this._messages = [...this._messages, message];
    this.emit();
  };

  popMessage = () => {
    this._messages = this._messages.slice(0, -1);
    this.emit();
  };

  replaceMessage = (index: number, message: UIMessage) => {
    const next = [...this._messages];
    // Clone so streamed updates to the same message object still re-render.
    next[index] = this.snapshot(message);
    this._messages = next;
    this.emit();
  };

  snapshot = <T>(thing: T): T => structuredClone(thing);

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  emit = () => {
    this.listeners.forEach((listener) => listener());
  };
}

type TurnFinishedListener = () => void;

class AdminAgentChat extends AbstractChat<UIMessage> {
  readonly store: AdminChatState;
  private readonly finishListeners: Set<TurnFinishedListener>;

  constructor({
    messages,
    ...init
  }: Omit<ChatInit<UIMessage>, "onFinish"> & { messages?: UIMessage[] }) {
    const store = new AdminChatState(messages);
    const finishListeners = new Set<TurnFinishedListener>();
    super({
      ...init,
      state: store,
      onFinish: ({ isAbort, isError }) => {
        if (!isAbort && !isError) finishListeners.forEach((fn) => fn());
      },
    });
    this.store = store;
    this.finishListeners = finishListeners;
  }

  /** Subscribe to finished assistant turns. Returns an unsubscribe function. */
  onTurnFinished = (listener: TurnFinishedListener) => {
    this.finishListeners.add(listener);
    return () => {
      this.finishListeners.delete(listener);
    };
  };

  /** Status and error live on the state object; notify React when they change. */
  protected override setStatus(args: { status: ChatStatus; error?: Error }) {
    super.setStatus(args);
    this.store.emit();
  }
}

function createThreadId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ?
      `admin-${crypto.randomUUID()}`
    : `admin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

type UseAdminAgentChatOptions = {
  /** Called after every finished assistant turn (e.g. to refresh pending drafts). */
  onTurnFinished?: () => void;
};

/**
 * Chat with the store's content agent through `/api/admin/agent`.
 * Returns everything the chat UI needs; one chat instance per thread.
 */
export function useAdminAgentChat({
  onTurnFinished,
}: UseAdminAgentChatOptions = {}) {
  const [threadId, setThreadId] = React.useState(createThreadId);

  const chat = React.useMemo(
    () =>
      new AdminAgentChat({
        id: threadId,
        transport: new DefaultChatTransport({
          api: ADMIN_AGENT_API,
          // Sanity keeps the thread history, so send only the newest message
          // (a user turn, or an assistant turn carrying approval responses).
          prepareSendMessagesRequest: ({ messages, trigger, messageId }) => ({
            body: {
              threadId,
              trigger,
              messageId,
              message: messages.at(-1),
            },
          }),
        }),
        // After the owner approves/denies a write, continue the turn automatically.
        sendAutomaticallyWhen:
          lastAssistantMessageIsCompleteWithApprovalResponses,
      }),
    [threadId],
  );

  React.useEffect(() => {
    if (!onTurnFinished) return;
    return chat.onTurnFinished(onTurnFinished);
  }, [chat, onTurnFinished]);

  // Stop any running stream when the thread changes or the panel unmounts.
  React.useEffect(
    () => () => {
      void chat.stop();
    },
    [chat],
  );

  const subscribe = chat.store.subscribe;
  const messages = React.useSyncExternalStore(
    subscribe,
    () => chat.store.messages,
    () => chat.store.messages,
  );
  const status = React.useSyncExternalStore(
    subscribe,
    () => chat.store.status,
    () => chat.store.status,
  );
  const error = React.useSyncExternalStore(
    subscribe,
    () => chat.store.error,
    () => chat.store.error,
  );

  const startNewThread = React.useCallback(() => {
    setThreadId(createThreadId());
  }, []);

  return {
    threadId,
    messages,
    status,
    error,
    isBusy: status === "submitted" || status === "streaming",
    sendText: (text: string) => chat.sendMessage({ text }),
    stop: () => chat.stop(),
    regenerate: () => chat.regenerate(),
    clearError: () => chat.clearError(),
    respondToApproval: (id: string, approved: boolean, reason?: string) =>
      chat.addToolApprovalResponse({ id, approved, reason }),
    startNewThread,
  };
}

export type AdminAgentChatHelpers = ReturnType<typeof useAdminAgentChat>;
