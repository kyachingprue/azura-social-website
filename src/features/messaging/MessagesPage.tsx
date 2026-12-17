'use client';

import {
  ArrowLeft,
  Check,
  Circle,
  MessageCircle,
  MessageSquarePlus,
  Search,
  Send,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {toast} from 'sonner';
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {useAutoRevealScroll} from '@/src/hooks/useAutoRevealScroll';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {announceInboxChange} from '@/src/hooks/useInboxSummary';
import {connectRealtime, getRealtimeSocket} from '@/src/lib/realtime';
import {cn} from '@/src/lib/cn';
import {formatTimeClock} from '@/src/utils/format';

interface Person {
  id: string;
  name: string | null;
  username: string | null;
  image: string | null;
  isVerified: boolean;
  role: string;
}

interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  sender: Person;
  clientId?: string;
}

interface Conversation {
  id: string;
  title: string | null;
  isGroup: boolean;
  updatedAt: string;
  unreadCount: number;
  lastMessagePreview: string;
  lastMessageAt: string;
  participants: Person[];
  messages: ChatMessage[];
}

interface IncomingMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  sender: Person;
  clientId?: string;
}

interface MessagesResponse {
  currentUserId: string;
  conversations: Conversation[];
  contacts: Person[];
}

function isIncomingMessage(payload: unknown): payload is IncomingMessage {
  if (!payload || typeof payload !== 'object') return false;
  const message = payload as Record<string, unknown>;
  if (
    typeof message.id !== 'string' ||
    typeof message.conversationId !== 'string' ||
    typeof message.senderId !== 'string' ||
    typeof message.body !== 'string' ||
    typeof message.createdAt !== 'string' ||
    !message.sender ||
    typeof message.sender !== 'object'
  ) {
    return false;
  }
  const sender = message.sender as Record<string, unknown>;
  if (typeof sender.id !== 'string') return false;
  return (
    message.clientId === undefined || typeof message.clientId === 'string'
  );
}

function getPersonName(person?: Person) {
  return person?.name?.trim() || person?.username || 'Azura member';
}

export function MessagesPage() {
  useDocumentMeta(
    'Messages',
    'Private conversations with live messaging and online presence.'
  );

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [contacts, setContacts] = useState<Person[]>([]);
  const [currentUserId, setCurrentUserId] = useState('');
  const [activeConversationId, setActiveConversationId] = useState('');
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [groupTitle, setGroupTitle] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isCreatingConversation, setIsCreatingConversation] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const messageScrollRef = useRef<HTMLDivElement>(null);
  const {isScrolling, onScroll} = useAutoRevealScroll();
  const {
    isScrolling: inboxScrolling,
    onScroll: onInboxScroll,
  } = useAutoRevealScroll();
  const {
    isScrolling: contactsScrolling,
    onScroll: onContactsScroll,
  } = useAutoRevealScroll();
  const socketRef = useRef<ReturnType<typeof getRealtimeSocket>>(undefined);
  const conversationsRef = useRef(conversations);
  const failedDraftRef = useRef('');

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  useEffect(() => {
    if (!activeConversationId) return;
    socketRef.current?.emit('conversation:join', activeConversationId);

    const active = conversationsRef.current.find(
      (conversation) => conversation.id === activeConversationId
    );
    if (!active?.unreadCount) return;

    void fetch(`/api/messages/${activeConversationId}`, {method: 'PATCH'})
      .then((response) => {
        if (!response.ok) throw new Error('Unable to mark conversation as read.');
        announceInboxChange();
      })
      .catch((error) => {
        console.error('Unable to mark conversation as read.', error);
        toast.error('Unable to update read status.');
      });
  }, [activeConversationId]);

  const loadMessages = useCallback(async () => {
    const response = await fetch('/api/messages', {cache: 'no-store'});
    if (!response.ok) throw new Error('Unable to load conversations.');
    const data = (await response.json()) as MessagesResponse;
    const requestedConversationId = new URLSearchParams(
      window.location.search
    ).get('conversationId');
    setCurrentUserId(data.currentUserId);
    setConversations(data.conversations);
    setContacts(data.contacts);
    setActiveConversationId((current) => {
      const preferredId = requestedConversationId || current;
      return data.conversations.some(
        (conversation) => conversation.id === preferredId
      )
        ? preferredId
        : data.conversations[0]?.id ?? '';
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        await loadMessages();
      } catch (error) {
        console.error('Unable to load conversations.', error);
        if (!cancelled) toast.error('Unable to load your conversations.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [loadMessages]);

  useEffect(() => {
    let cancelled = false;
    let socket = getRealtimeSocket();

    const attachListeners = () => {
      if (!socket) return;
      socketRef.current = socket;

      const onConnect = () => {
        setIsConnected(true);
        socket?.emit('presence:request');
        conversationsRef.current.forEach((conversation) => {
          socket?.emit('conversation:join', conversation.id);
        });
      };
      const onDisconnect = () => {
        setIsConnected(false);
        setIsSending(false);
        setDraft((current) => current || failedDraftRef.current);
        failedDraftRef.current = '';
      };
      const onPresenceState = (ids: unknown) => {
        if (Array.isArray(ids) && ids.every((id) => typeof id === 'string')) {
          setOnlineUserIds(ids);
        }
      };
      const onPresenceOnline = (payload: {userId?: string}) => {
        if (!payload.userId) return;
        setOnlineUserIds((current) =>
          current.includes(payload.userId!) ? current : [...current, payload.userId!]
        );
      };
      const onPresenceOffline = (payload: {userId?: string}) => {
        if (payload.userId) {
          setOnlineUserIds((current) =>
            current.filter((userId) => userId !== payload.userId)
          );
        }
      };
      const onNewMessage = (payload: unknown) => {
        if (!isIncomingMessage(payload)) return;
        const incoming: ChatMessage = payload;
        if (incoming.senderId === currentUserId) {
          setIsSending(false);
          failedDraftRef.current = '';
        }
        setConversations((current) =>
          current
            .map((conversation) => {
              if (conversation.id !== incoming.conversationId) return conversation;
              const pendingIndex = incoming.clientId
                ? conversation.messages.findIndex(
                    (message) => message.clientId === incoming.clientId
                  )
                : -1;
              if (
                pendingIndex === -1 &&
                conversation.messages.some((message) => message.id === incoming.id)
              ) {
                return conversation;
              }
              const messages =
                pendingIndex >= 0
                  ? conversation.messages.map((message, index) =>
                      index === pendingIndex ? incoming : message
                    )
                  : [...conversation.messages, incoming];
              const isActive = conversation.id === activeConversationId;
              return {
                ...conversation,
                messages,
                lastMessagePreview: incoming.body,
                lastMessageAt: incoming.createdAt,
                unreadCount:
                  incoming.senderId === currentUserId || isActive
                    ? 0
                    : conversation.unreadCount + 1,
              };
            })
            .sort(
              (first, second) =>
                new Date(second.lastMessageAt).getTime() -
                new Date(first.lastMessageAt).getTime()
            )
        );
        if (
          incoming.conversationId === activeConversationId &&
          incoming.senderId !== currentUserId
        ) {
          void fetch(`/api/messages/${incoming.conversationId}`, {
            method: 'PATCH',
          }).then((response) => {
            if (!response.ok) throw new Error('Unable to mark conversation as read.');
            announceInboxChange();
          }).catch((error) => {
            console.error('Unable to update message read status.', error);
          });
        }
      };
      const onMessageError = (payload: {message?: string; clientId?: string}) => {
        setIsSending(false);
        setDraft((current) => current || failedDraftRef.current);
        failedDraftRef.current = '';
        if (payload.clientId) {
          setConversations((current) =>
            current.map((conversation) => ({
              ...conversation,
              messages: conversation.messages.filter(
                (message) => message.clientId !== payload.clientId
              ),
            }))
          );
        }
        toast.error(payload.message || 'Unable to send this message.');
      };

      socket.on('connect', onConnect);
      socket.on('disconnect', onDisconnect);
      socket.on('presence:state', onPresenceState);
      socket.on('presence:online', onPresenceOnline);
      socket.on('presence:offline', onPresenceOffline);
      socket.on('message:new', onNewMessage);
      socket.on('message:error', onMessageError);
      if (socket.connected) onConnect();

      return () => {
        socket?.off('connect', onConnect);
        socket?.off('disconnect', onDisconnect);
        socket?.off('presence:state', onPresenceState);
        socket?.off('presence:online', onPresenceOnline);
        socket?.off('presence:offline', onPresenceOffline);
        socket?.off('message:new', onNewMessage);
        socket?.off('message:error', onMessageError);
      };
    };

    let detach = attachListeners();
    if (!socket) {
      const connect = async () => {
        try {
          const response = await fetch('/api/socket/token', {method: 'POST'});
          if (!response.ok) throw new Error('Unable to authorize realtime connection.');
          const data = (await response.json()) as {token: string};
          if (cancelled) return;
          socket = connectRealtime(data.token);
          detach = attachListeners();
        } catch (error) {
          console.error('Unable to connect realtime messaging.', error);
          if (!cancelled) toast.error('Live messaging is temporarily unavailable.');
        }
      };
      void connect();
    }

    return () => {
      cancelled = true;
      detach?.();
    };
  }, [activeConversationId, currentUserId]);

  const activeConversation = conversations.find(
    (conversation) => conversation.id === activeConversationId
  );
  useEffect(() => {
    const container = messageScrollRef.current;
    if (!container) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth',
    });
  }, [activeConversationId, activeConversation?.messages.length]);
  const otherParticipants =
    activeConversation?.participants.filter(
      (participant) => participant.id !== currentUserId
    ) ?? [];
  const activePerson = otherParticipants[0];
  const conversationName = activeConversation?.isGroup
    ? activeConversation.title || 'Group conversation'
    : getPersonName(activePerson);
  const onlineCount = onlineUserIds.filter((id) => id !== currentUserId).length;

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conversation) => {
      const name = conversation.isGroup
        ? conversation.title || ''
        : getPersonName(
            conversation.participants.find(
              (participant) => participant.id !== currentUserId
            )
          );
      return (
        name.toLowerCase().includes(query) ||
        conversation.lastMessagePreview.toLowerCase().includes(query)
      );
    });
  }, [conversations, currentUserId, search]);

  const filteredContacts = contacts.filter((contact) => {
    const query = contactSearch.trim().toLowerCase();
    return (
      contact.id !== currentUserId &&
      (getPersonName(contact).toLowerCase().includes(query) ||
        (contact.username ?? '').toLowerCase().includes(query))
    );
  });

  const openConversation = (conversationId: string) => {
    setActiveConversationId(conversationId);
    setMobileChatOpen(true);
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === conversationId
          ? {...conversation, unreadCount: 0}
          : conversation
      )
    );
    if (socketRef.current?.connected) {
      socketRef.current.emit('conversation:join', conversationId);
    }
  };

  const handleSend = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !activeConversation || !socketRef.current?.connected) {
      if (!socketRef.current?.connected) {
        toast.error('Reconnect to send messages.');
      }
      return;
    }
    failedDraftRef.current = body;
    const clientId = globalThis.crypto.randomUUID();
    setIsSending(true);
    const sender = activeConversation.participants.find(
      (participant) => participant.id === currentUserId
    );
    const optimisticMessage: ChatMessage = {
      id: `pending-${clientId}`,
      conversationId: activeConversation.id,
      senderId: currentUserId,
      body,
      createdAt: new Date().toISOString(),
      sender:
        sender ??
        ({
          id: currentUserId,
          name: null,
          username: null,
          image: null,
          isVerified: false,
          role: 'NORMAL_USER',
        } satisfies Person),
      clientId,
    };
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === activeConversation.id
          ? {
              ...conversation,
              messages: [...conversation.messages, optimisticMessage],
              lastMessagePreview: body,
              lastMessageAt: optimisticMessage.createdAt,
            }
          : conversation
      )
    );
    socketRef.current.emit('message:create', {
      conversationId: activeConversation.id,
      body,
      clientId,
    });
    setDraft('');
  };

  const handleCreateConversation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedIds.length === 0) return;
    setIsCreatingConversation(true);
    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          participantIds: selectedIds,
          title: groupTitle.trim() || undefined,
        }),
      });
      const data = (await response.json()) as {
        conversationId?: string;
        error?: string;
      };
      if (!response.ok || !data.conversationId) {
        throw new Error(data.error || 'Unable to create conversation.');
      }
      await loadMessages();
      setActiveConversationId(data.conversationId);
      setMobileChatOpen(true);
      setShowNewConversation(false);
      setSelectedIds([]);
      setGroupTitle('');
      setContactSearch('');
      toast.success('Conversation ready');
    } catch (error) {
      console.error('Unable to create conversation.', error);
      toast.error(
        error instanceof Error ? error.message : 'Unable to create conversation.'
      );
    } finally {
      setIsCreatingConversation(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 sm:py-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600 dark:text-cyan-400">
            Your conversations
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
            Messages
          </h1>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-300">
          {isConnected ? (
            <Wifi className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <WifiOff className="h-3.5 w-3.5 text-amber-500" />
          )}
          {isConnected ? 'Live connection' : 'Reconnecting'}
          <span className="mx-1 h-3 w-px bg-slate-200 dark:bg-slate-700" />
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {onlineCount} online
        </div>
      </div>

      <div className="grid h-[calc(100dvh-10.5rem)] min-h-[520px] max-h-[850px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_70px_-35px_rgba(15,23,42,0.28)] dark:border-slate-800 dark:bg-[#0B1426] md:grid-cols-[320px_minmax(0,1fr)]">
        <aside
          className={cn(
            'flex min-h-0 flex-col border-r border-slate-200 dark:border-slate-800',
            mobileChatOpen ? 'hidden md:flex' : 'flex'
          )}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Inbox
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {conversations.length} conversations
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setShowNewConversation(true)}
              aria-label="Start a conversation"
            >
              <MessageSquarePlus className="h-4 w-4" />
              <span className="hidden sm:inline">New</span>
            </Button>
          </div>

          <div className="p-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search messages"
                aria-label="Search conversations"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100 dark:focus:border-cyan-500 dark:focus:ring-cyan-950"
              />
            </label>
          </div>

          <div
            onScroll={onInboxScroll}
            className={cn(
              'scroll-y-reveal min-h-0 flex-1 px-2 pb-3',
              inboxScrolling && 'is-scrolling'
            )}
          >
            {isLoading ? (
              <div className="space-y-2 px-1">
                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="h-[76px] animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/60"
                  />
                ))}
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="mx-2 mt-4 rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-slate-700">
                <MessageCircle className="mx-auto h-6 w-6 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {search ? 'No matching chats' : 'Your inbox is quiet'}
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Start a conversation and it will appear here.
                </p>
                {!search && (
                  <button
                    type="button"
                    onClick={() => setShowNewConversation(true)}
                    className="mt-3 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-cyan-400"
                  >
                    Find someone to message
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-1">
                {filteredConversations.map((conversation) => {
                  const person = conversation.participants.find(
                    (participant) => participant.id !== currentUserId
                  );
                  const name = conversation.isGroup
                    ? conversation.title || 'Group conversation'
                    : getPersonName(person);
                  const online = Boolean(person && onlineUserIds.includes(person.id));
                  return (
                    <button
                      key={conversation.id}
                      type="button"
                      onClick={() => openConversation(conversation.id)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition',
                        conversation.id === activeConversationId
                          ? 'bg-blue-50 ring-1 ring-blue-100 dark:bg-blue-950/40 dark:ring-blue-900/70'
                          : 'hover:bg-slate-50 dark:hover:bg-[#132038]'
                      )}
                    >
                      <span className="relative shrink-0">
                        <Avatar
                          name={name}
                          src={conversation.isGroup ? undefined : person?.image ?? undefined}
                          size="md"
                        />
                        {conversation.isGroup ? (
                          <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white dark:border-[#0B1426]">
                            <Users className="h-2 w-2" />
                          </span>
                        ) : (
                          <span
                            className={cn(
                              'absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white dark:border-[#0B1426]',
                              online ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                            )}
                          />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {name}
                          </span>
                          <span className="shrink-0 text-[10px] text-slate-400">
                            {formatTimeClock(conversation.lastMessageAt)}
                          </span>
                        </span>
                        <span className="mt-1 flex items-center justify-between gap-2">
                          <span className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {conversation.lastMessagePreview || 'Start the conversation'}
                          </span>
                          {conversation.unreadCount > 0 && (
                            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[10px] font-bold text-white">
                              {conversation.unreadCount}
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 px-4 py-3 dark:border-slate-800">
            <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {onlineCount} people active now
            </p>
          </div>
        </aside>

        <section
          className={cn(
            'min-h-0 flex-col',
            mobileChatOpen ? 'flex' : 'hidden md:flex'
          )}
        >
          {activeConversation ? (
            <>
              <header className="flex min-h-[72px] items-center justify-between border-b border-slate-100 px-3 py-3 dark:border-slate-800 sm:px-5">
                <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileChatOpen(false)}
                    aria-label="Back to conversations"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 md:hidden dark:hover:bg-[#132038]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <Avatar
                    name={conversationName}
                    src={activeConversation.isGroup ? undefined : activePerson?.image ?? undefined}
                    size="sm"
                  />
                  <div className="min-w-0">
                    {activePerson && !activeConversation.isGroup ? (
                      <Link
                        to={`/profile/${activePerson.id}`}
                        className="block truncate text-sm font-bold text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-cyan-300"
                      >
                        {conversationName}
                      </Link>
                    ) : (
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                        {conversationName}
                      </p>
                    )}
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      {activeConversation.isGroup ? (
                        <>
                          <Users className="h-3 w-3" />
                          {activeConversation.participants.length} members
                        </>
                      ) : (
                        <>
                          <Circle
                            className={cn(
                              'h-2 w-2 fill-current',
                              activePerson && onlineUserIds.includes(activePerson.id)
                                ? 'text-emerald-500'
                                : 'text-slate-300 dark:text-slate-600'
                            )}
                          />
                          {activePerson && onlineUserIds.includes(activePerson.id)
                            ? 'Active now'
                            : 'Inactive'}
                          {activePerson?.username && ` · @${activePerson.username}`}
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <span className="hidden items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-[11px] text-slate-500 sm:flex dark:bg-[#060D1B] dark:text-slate-400">
                  {isConnected ? (
                    <Wifi className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <WifiOff className="h-3 w-3 text-amber-500" />
                  )}
                  {isConnected ? 'Encrypted connection' : 'Connecting'}
                </span>
              </header>

              <div className="flex min-h-0 flex-1 flex-col bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-50/80 via-white to-white px-3 py-4 dark:from-[#101c32] dark:via-[#0B1426] dark:to-[#0B1426] sm:px-6">
                <div className="mb-4 text-center">
                  <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:border-slate-700 dark:bg-[#0B1426]">
                    Messages are private to this conversation
                  </span>
                </div>
                <div
                  ref={messageScrollRef}
                  onScroll={onScroll}
                  className={cn(
                    'scroll-y-reveal min-h-0 flex-1 space-y-4 overflow-y-auto px-1 pb-3',
                    isScrolling && 'is-scrolling'
                  )}
                >
                  {activeConversation.messages.map((message, index) => {
                    const isSelf = message.senderId === currentUserId;
                    const showSender =
                      activeConversation.isGroup &&
                      !isSelf &&
                      activeConversation.messages[index - 1]?.senderId !== message.senderId;
                    return (
                      <div
                        key={message.id}
                        className={cn(
                          'flex items-end gap-2',
                          isSelf ? 'justify-end' : 'justify-start'
                        )}
                      >
                        {!isSelf && (
                          <Avatar
                            name={getPersonName(message.sender)}
                            src={message.sender.image ?? undefined}
                            size="xs"
                            className="mb-4"
                          />
                        )}
                        <div
                          className={cn(
                            'flex max-w-[84%] flex-col sm:max-w-[72%]',
                            isSelf ? 'items-end' : 'items-start'
                          )}
                        >
                          {showSender && (
                            <span className="mb-1 px-2 text-[10px] font-semibold text-slate-500">
                              {getPersonName(message.sender)}
                            </span>
                          )}
                          <div
                            className={cn(
                              'rounded-2xl px-4 py-2.5 text-sm leading-6 shadow-sm',
                              isSelf
                                ? 'rounded-br-md bg-gradient-to-br from-blue-600 to-indigo-600 text-white'
                                : 'rounded-bl-md border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-[#132038] dark:text-slate-100'
                            )}
                          >
                            <p className="whitespace-pre-wrap break-words">{message.body}</p>
                          </div>
                          <div className="mt-1 flex items-center gap-1.5 px-1 text-[10px] text-slate-400">
                            <span>{formatTimeClock(message.createdAt)}</span>
                            {isSelf && <Check className="h-3 w-3" />}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {activeConversation.messages.length === 0 && (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-cyan-300">
                        <MessageCircle className="h-6 w-6" />
                      </span>
                      <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                        Say hello to {conversationName}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Your conversation starts with the first message.
                      </p>
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleSend}
                  className="mt-3 flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm focus-within:border-blue-300 focus-within:ring-4 focus-within:ring-blue-50 dark:border-slate-700 dark:bg-[#0B1426] dark:focus-within:border-cyan-800 dark:focus-within:ring-cyan-950/50"
                >
                  <textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        event.currentTarget.form?.requestSubmit();
                      }
                    }}
                    rows={1}
                    maxLength={4000}
                    placeholder="Write a message..."
                    aria-label="Write a message"
                    className="max-h-28 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-sm leading-5 text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!draft.trim() || isSending || !isConnected}
                    className="mb-0.5 h-9 w-9 shrink-0 rounded-xl p-0"
                    aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
                <p className="mt-2 px-1 text-[10px] text-slate-400">
                  Enter to send · Shift + Enter for a new line
                </p>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-cyan-100 text-blue-700 dark:from-blue-950 dark:to-cyan-950 dark:text-cyan-300">
                <MessageCircle className="h-7 w-7" />
              </span>
              <h2 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
                Your space to connect
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
                Choose a conversation or start a new one with someone in the community.
              </p>
              <Button className="mt-5" onClick={() => setShowNewConversation(true)}>
                <MessageSquarePlus className="h-4 w-4" />
                Start a conversation
              </Button>
            </div>
          )}
        </section>
      </div>

      <Modal
        open={showNewConversation}
        onClose={() => {
          setShowNewConversation(false);
          setSelectedIds([]);
          setGroupTitle('');
        }}
        title="Start a conversation"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateConversation} className="space-y-4">
          <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
            Select one person for a direct chat, or several people to create a group.
          </p>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Group name <span className="font-normal text-slate-400">(optional)</span>
            </span>
            <input
              value={groupTitle}
              onChange={(event) => setGroupTitle(event.target.value)}
              maxLength={120}
              placeholder="Name this group"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
          </label>
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={contactSearch}
              onChange={(event) => setContactSearch(event.target.value)}
              placeholder="Find people"
              aria-label="Find people"
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#060D1B]"
            />
          </label>
          <div
            onScroll={onContactsScroll}
            className={cn(
              'scroll-y-reveal max-h-60 space-y-1 rounded-lg border border-slate-100 p-1 dark:border-slate-800',
              contactsScrolling && 'is-scrolling'
            )}
          >
            {filteredContacts.map((contact) => {
              const checked = selectedIds.includes(contact.id);
              return (
                <label
                  key={contact.id}
                  className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-slate-50 dark:hover:bg-[#132038]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedIds((current) =>
                        checked
                          ? current.filter((id) => id !== contact.id)
                          : [...current, contact.id]
                      )
                    }
                    className="h-4 w-4 accent-blue-600"
                  />
                  <Avatar
                    name={getPersonName(contact)}
                    src={contact.image ?? undefined}
                    size="sm"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                      {getPersonName(contact)}
                    </span>
                    {contact.username && (
                      <span className="block truncate text-xs text-slate-500">
                        @{contact.username}
                      </span>
                    )}
                  </span>
                  {onlineUserIds.includes(contact.id) && (
                    <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                      Active
                    </span>
                  )}
                </label>
              );
            })}
            {filteredContacts.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-500">
                No people found.
              </p>
            )}
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="text-xs text-slate-500">
              {selectedIds.length} selected
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowNewConversation(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={selectedIds.length === 0 || isCreatingConversation}
              >
                {isCreatingConversation ? 'Creating...' : 'Continue'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
