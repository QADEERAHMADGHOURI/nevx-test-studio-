import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { IconAlertTriangle, IconMessageCircle, IconSend } from '@tabler/icons-react';
import { motion } from 'motion/react';
import { apiFetch, ApiError } from '../lib/api';
import { TRANSLATIONS, type LanguageCode } from '../lib/pakistanData';
import type { ChatMessage, UserProfile } from '../types/marketplace';

interface MessagesViewProps {
  user: UserProfile | null;
  lang: LanguageCode;
  initialPartner: { id: string; name: string; listingId?: string; requestId?: string } | null;
  onOpenAuth: () => void;
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

export function MessagesView({ user, lang, initialPartner, onOpenAuth, onToast }: MessagesViewProps) {
  const t = TRANSLATIONS[lang];
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [activePartnerId, setActivePartnerId] = useState<string>(initialPartner?.id || '');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const loadMessages = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ messages: ChatMessage[] }>('/api/messages');
      setMessages(res.messages);
      if (!activePartnerId && initialPartner?.id) {
        setActivePartnerId(initialPartner.id);
      } else if (!activePartnerId && res.messages.length > 0) {
        const first = res.messages[res.messages.length - 1]!;
        setActivePartnerId(first.sender_id === user.id ? first.receiver_id : first.sender_id);
      }
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : t.loadErrorBanner, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPartner?.id) setActivePartnerId(initialPartner.id);
  }, [initialPartner?.id]);

  useEffect(() => {
    loadMessages();
  }, [user?.id]);

  const partners = useMemo(() => {
    if (!user) return [];
    const map = new Map<string, { id: string; name: string; lastBody: string; lastTime: string }>();
    if (initialPartner?.id) {
      map.set(initialPartner.id, {
        id: initialPartner.id,
        name: initialPartner.name,
        lastBody: t.startConversation,
        lastTime: '',
      });
    }
    for (const m of messages) {
      const otherId = m.sender_id === user.id ? m.receiver_id : m.sender_id;
      const otherName = m.sender_id === user.id ? m.receiver_name : m.sender_name;
      map.set(otherId, {
        id: otherId,
        name: otherName,
        lastBody: m.body,
        lastTime: m.created_at,
      });
    }
    return Array.from(map.values());
  }, [messages, user, initialPartner, t.startConversation]);

  const thread = useMemo(() => {
    if (!user || !activePartnerId) return [];
    return messages.filter(
      (m) =>
        (m.sender_id === user.id && m.receiver_id === activePartnerId) ||
        (m.sender_id === activePartnerId && m.receiver_id === user.id),
    );
  }, [messages, user, activePartnerId]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !activePartnerId || !draft.trim() || sending) return;
    setSending(true);
    try {
      await apiFetch('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          receiverId: activePartnerId,
          body: draft.trim(),
          listingId: initialPartner?.id === activePartnerId ? initialPartner.listingId : undefined,
          requestId: initialPartner?.id === activePartnerId ? initialPartner.requestId : undefined,
        }),
      });
      setDraft('');
      await loadMessages();
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : t.loadErrorBanner, 'error');
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-12 pb-24 sm:px-6">
        <div className="glass-panel rounded-3xl p-8 text-center">
          <IconMessageCircle className="mx-auto h-10 w-10 text-[#2B5B84] mb-3" stroke={1.75} />
          <h1 className="font-display text-2xl font-bold text-[#1A2B3C]">{t.msgSignInTitle}</h1>
          <p className="mt-2 text-sm text-[#4B6075]">{t.msgSignInSub}</p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-6 rounded-xl bg-[#2B5B84] px-6 py-3 text-sm font-semibold text-white hover:bg-[#204668]"
          >
            {t.signIn}
          </button>
        </div>
      </section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-6xl px-4 py-8 pb-24 sm:px-6 space-y-4"
    >
      <div className="rounded-2xl border border-[#E4D1AE] bg-[#FAF3E6] px-4 py-3 flex items-center gap-2.5">
        <IconAlertTriangle className="h-4 w-4 text-[#8F601A] shrink-0" stroke={1.75} />
        <p className="text-xs text-[#4B6075]">{t.safetyMessage}</p>
      </div>

      <div className="glass-panel rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[500px]">
        {/* Conversation List */}
        <aside className="md:col-span-4 border-b md:border-b-0 md:border-e border-[#D9E2EC] bg-[#F8FAFC] p-4 space-y-2">
          <h1 className="font-display text-lg font-bold text-[#1A2B3C] px-2 pb-2">{t.navMessages}</h1>
          {loading && partners.length === 0 ? (
            <p className="text-xs text-[#4B6075] px-2">{t.loadingChats}</p>
          ) : partners.length === 0 ? (
            <p className="text-xs text-[#4B6075] px-2 py-4">{t.noConversations}</p>
          ) : (
            partners.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActivePartnerId(p.id)}
                className={`w-full rounded-xl p-3 text-start transition-colors ${
                  activePartnerId === p.id
                    ? 'bg-[#E4EDF5] border border-[#BFD2E4]'
                    : 'bg-white border border-transparent hover:bg-[#EAF0F5]'
                }`}
              >
                <p dir="auto" className="text-sm font-semibold text-[#1A2B3C] truncate">
                  {p.name}
                </p>
                <p dir="auto" className="mt-0.5 text-xs text-[#4B6075] truncate">
                  {p.lastBody}
                </p>
              </button>
            ))
          )}
        </aside>

        {/* Thread Area */}
        <div className="md:col-span-8 flex flex-col justify-between p-4 sm:p-6 bg-white">
          {activePartnerId ? (
            <>
              <div className="space-y-3 max-h-[360px] overflow-y-auto pe-1">
                {thread.length === 0 ? (
                  <p className="text-xs text-[#4B6075] text-center py-10">{t.saySalamPrompt}</p>
                ) : (
                  thread.map((m) => {
                    const mine = m.sender_id === user.id;
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                            mine
                              ? 'bg-[#2B5B84] text-white font-medium'
                              : 'bg-[#F4F6F8] border border-[#D9E2EC] text-[#1A2B3C]'
                          }`}
                        >
                          {m.listing_title && (
                            <p className={`text-[11px] font-medium mb-1 ${mine ? 'text-white/85' : 'text-[#2B5B84]'}`}>
                              {t.rePrefix} <span dir="auto">{m.listing_title}</span>
                            </p>
                          )}
                          <p dir="auto" className="leading-relaxed break-words">
                            {m.body}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} className="mt-4 flex gap-2.5 border-t border-[#D9E2EC] pt-4">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={t.writeMessagePlaceholder}
                  maxLength={1000}
                  className="glass-input flex-1 rounded-xl px-4 py-2.5 text-sm min-h-[44px]"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label={t.sendMessageAria}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2B5B84] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#204668] disabled:opacity-50 min-h-[44px]"
                >
                  <IconSend className="h-4 w-4" stroke={1.85} />
                  <span className="hidden sm:inline">{t.send}</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[#4B6075]">{t.selectConversation}</div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
