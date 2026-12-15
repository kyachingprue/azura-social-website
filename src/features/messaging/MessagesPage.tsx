'use client';

import {
  CheckCheck,
  ImagePlus,
  Info,
  Search,
  Send,
  Smile,
  Users,
} from 'lucide-react';
import {useCallback, useMemo, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {toast} from 'sonner';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {
  createGroupConversation,
  sendMessage,
  setActiveConversation,
  toggleMessageReaction,
} from '@/src/store/slices/messagingSlice';
import {formatTimeClock} from '@/src/utils/format';

const QUICK_EMOJIS = ['👍', '💙', '🙌', '📷', '✨', '🌊'];

export function MessagesPage() {
  useDocumentMeta('Messages', 'Direct and group messaging with attachments, reactions, and read receipts.');

  const dispatch = useAppDispatch();
  const conversations = useAppSelector((s) => s.messaging.conversations);
  const messagesMap = useAppSelector((s) => s.messaging.messagesByConversation);
  const activeConvId = useAppSelector((s) => s.messaging.activeConversationId);
  const users = useAppSelector((s) => s.auth.users);
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);

  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupTitle, setGroupTitle] = useState('');
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(['usr_kenji', 'usr_marcus']);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeConv = conversations.find((c) => c.id === activeConvId) || conversations[0];
  const messages = activeConv ? messagesMap[activeConv.id] || [] : [];

  const getConversationDisplay = useCallback((convId: string) => {
    const conv = conversations.find((c) => c.id === convId);
    if (!conv) return {userId: undefined, name: 'Conversation', subtitle: '', avatar: undefined, role: undefined, isVerified: false};
    if (conv.isGroup) {
      return {
        userId: undefined,
        name: conv.title || 'Group Chat',
        subtitle: `${conv.participantIds.length} members`,
        avatar: undefined,
        role: undefined,
        isVerified: false,
      };
    }
    const otherId = conv.participantIds.find((id) => id !== currentUserId) || conv.participantIds[0];
    const other = users.find((u) => u.id === otherId);
    return {
      userId: other?.id,
      name: other?.displayName || 'Creator',
      subtitle: other ? `@${other.username}` : '',
      avatar: other?.avatarUrl,
      role: other?.role,
      isVerified: Boolean(other?.isVerified),
    };
  }, [conversations, currentUserId, users]);

  const filteredConvs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => {
      const info = getConversationDisplay(c.id);
      return (
        info.name.toLowerCase().includes(q) ||
        c.lastMessagePreview.toLowerCase().includes(q)
      );
    });
  }, [conversations, search, getConversationDisplay]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !activeConv) return;
    dispatch(
      sendMessage({
        conversationId: activeConv.id,
        senderId: currentUserId,
        body: draft.trim(),
      })
    );
    setDraft('');
    setShowEmojiPicker(false);
  };

  const handleAttachImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeConv) return;
    const previewUrl = URL.createObjectURL(file);
    dispatch(
      sendMessage({
        conversationId: activeConv.id,
        senderId: currentUserId,
        body: draft.trim() || 'Shared an image attachment',
        attachment: {
          id: `att_${Date.now()}`,
          type: 'image',
          name: file.name,
          previewUrl,
          sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        },
      })
    );
    setDraft('');
    e.target.value = '';
    toast.success('Image attached');
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupTitle.trim() || selectedParticipants.length === 0) return;
    dispatch(
      createGroupConversation({
        title: groupTitle.trim(),
        participantIds: selectedParticipants,
        creatorId: currentUserId,
      })
    );
    setGroupTitle('');
    setGroupModalOpen(false);
    toast.success('Group conversation created');
  };

  const activeInfo = activeConv ? getConversationDisplay(activeConv.id) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="grid h-[78vh] min-h-[540px] grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white md:grid-cols-12 dark:border-slate-800 dark:bg-[#0B1426]">
        {/* Left Conversation Sidebar */}
        <div className="flex flex-col border-b border-slate-200 md:col-span-4 md:border-b-0 md:border-r dark:border-slate-800">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
            <h1 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Messages
            </h1>
            <Button size="sm" variant="outline" onClick={() => setGroupModalOpen(true)}>
              <Users className="h-3.5 w-3.5" />
              New Group
            </Button>
          </div>

          <div className="p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
            {filteredConvs.map((conv) => {
              const info = getConversationDisplay(conv.id);
              const isSelected = conv.id === activeConv?.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => dispatch(setActiveConversation(conv.id))}
                  className={cn(
                    'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-blue-50/80 dark:bg-blue-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-[#132038]/50'
                  )}
                >
                  <Avatar name={info.name} src={info.avatar} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {info.name}
                        </p>
                        {info.role && (
                          <VerifiedBadge role={info.role} isVerified={info.isVerified} />
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                        {formatTimeClock(conv.lastMessageAt)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {conv.lastMessagePreview}
                      </p>
                      {conv.unreadCount > 0 && (
                        <span className="font-mono text-xs font-bold text-blue-600 dark:text-cyan-400 tabular-nums shrink-0">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Chat Area */}
        {activeConv && activeInfo && (
          <div className="flex flex-col md:col-span-8 min-h-0">
            {/* Chat Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              {activeInfo.userId ? (
                <Link
                  to={`/profile/${activeInfo.userId}`}
                  className="flex items-center gap-3 min-w-0 group"
                >
                  <Avatar name={activeInfo.name} src={activeInfo.avatar} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
                        {activeInfo.name}
                      </p>
                      {activeInfo.role && (
                        <VerifiedBadge role={activeInfo.role} isVerified={activeInfo.isVerified} />
                      )}
                    </div>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {activeInfo.subtitle}
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={activeInfo.name} src={activeInfo.avatar} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {activeInfo.name}
                      </p>
                      {activeInfo.role && (
                        <VerifiedBadge role={activeInfo.role} isVerified={activeInfo.isVerified} />
                      )}
                    </div>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {activeInfo.subtitle}
                    </p>
                  </div>
                </div>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowDetails((v) => !v)}
              >
                <Info className="h-4 w-4" />
                <span className="hidden sm:inline">Details</span>
              </Button>
            </div>

            <div className="flex flex-1 min-h-0">
              {/* Message Feed */}
              <div className="flex flex-1 flex-col min-h-0">
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.map((msg) => {
                    const isSelf = msg.senderId === currentUserId;
                    const sender = users.find((u) => u.id === msg.senderId);
                    return (
                      <div
                        key={msg.id}
                        className={cn(
                          'flex flex-col max-w-[82%]',
                          isSelf ? 'ml-auto items-end' : 'mr-auto items-start'
                        )}
                      >
                        {!isSelf && activeConv.isGroup && (
                          <span className="mb-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {sender?.displayName}
                          </span>
                        )}
                        <div
                          className={cn(
                            'rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                            isSelf
                              ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white'
                              : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-[#132038] dark:text-slate-100'
                          )}
                        >
                          {msg.attachment?.previewUrl && (
                            <img
                              src={msg.attachment.previewUrl}
                              alt={msg.attachment.name}
                              referrerPolicy="no-referrer"
                              className="mb-2 max-h-48 w-full rounded-lg object-cover"
                            />
                          )}
                          <p>{msg.body}</p>
                        </div>

                        <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                          <span className="tabular-nums">{formatTimeClock(msg.createdAt)}</span>
                          {isSelf && (
                            <CheckCheck
                              className={cn(
                                'h-3.5 w-3.5',
                                msg.isRead
                                  ? 'text-blue-600 dark:text-cyan-400'
                                  : 'text-slate-400'
                              )}
                            />
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              dispatch(
                                toggleMessageReaction({
                                  conversationId: activeConv.id,
                                  messageId: msg.id,
                                  emoji: '💙',
                                })
                              )
                            }
                            className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer"
                          >
                            {msg.reactions.length > 0 ? msg.reactions.join(' ') : 'React'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Compose Bar */}
                <div className="relative border-t border-slate-200 p-3 dark:border-slate-800">
                  {showEmojiPicker && (
                    <div className="mb-2 flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-700 dark:bg-[#060D1B]">
                      {QUICK_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setDraft((d) => `${d}${emoji}`)}
                          className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-[#132038] cursor-pointer"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleSend} className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAttachImage}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Attach image"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#132038] cursor-pointer"
                    >
                      <ImagePlus className="h-4.5 w-4.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker((v) => !v)}
                      aria-label="Toggle emoji picker"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#132038] cursor-pointer"
                    >
                      <Smile className="h-4.5 w-4.5" />
                    </button>
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Write a message..."
                      className="h-9 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
                    />
                    <Button type="submit" size="sm" disabled={!draft.trim()}>
                      <Send className="h-4 w-4" />
                    </Button>
                  </form>
                </div>
              </div>

              {/* Conversation Details Panel */}
              {showDetails && (
                <div className="hidden lg:block w-60 border-l border-slate-200 p-4 dark:border-slate-800 space-y-4">
                  <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Participants
                  </h3>
                  <div className="space-y-2.5">
                    {activeConv.participantIds.map((pid) => {
                      const member = users.find((u) => u.id === pid);
                      if (!member) return null;
                      return (
                        <div key={pid} className="flex items-center gap-2">
                          <Avatar name={member.displayName} src={member.avatarUrl} size="xs" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                                {member.displayName}
                              </p>
                              <VerifiedBadge role={member.role} isVerified={member.isVerified} />
                            </div>
                            <p className="truncate text-[11px] text-slate-500">
                              @{member.username}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Group Conversation Modal */}
      <Modal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title="Start Group Conversation"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Group Name
            </label>
            <input
              type="text"
              required
              value={groupTitle}
              onChange={(e) => setGroupTitle(e.target.value)}
              placeholder="e.g. Kyoto Field Shoot"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Select Members
            </p>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {users
                .filter((u) => u.id !== currentUserId && u.status === 'active')
                .map((u) => {
                  const checked = selectedParticipants.includes(u.id);
                  return (
                    <label
                      key={u.id}
                      className="flex items-center gap-2.5 text-sm cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedParticipants((prev) =>
                            checked ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                          )
                        }
                        className="h-4 w-4 accent-blue-600"
                      />
                      <span>{u.displayName}</span>
                      <span className="text-xs text-slate-400">@{u.username}</span>
                    </label>
                  );
                })}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setGroupModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Group</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
