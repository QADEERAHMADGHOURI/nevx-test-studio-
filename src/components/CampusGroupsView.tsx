import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  IconAlertCircle,
  IconArrowLeft,
  IconBuildingCommunity,
  IconCircleCheck,
  IconLock,
  IconPlus,
  IconRefresh,
  IconSchool,
  IconShieldCheck,
  IconUpload,
  IconUsers,
} from '@tabler/icons-react';
import { motion } from 'motion/react';
import { apiFetch, ApiError, fileToBase64 } from '../lib/api';
import {
  APPROVED_INSTITUTION_DOMAINS,
  PAKISTAN_LOCATIONS,
  TRANSLATIONS,
  translateApiError,
  translateCity,
  translateProvince,
  type LanguageCode,
} from '../lib/pakistanData';
import type { BookListing, BookRequest, CampusGroup, UserProfile } from '../types/marketplace';
import { BookCard } from './BookCard';

interface CampusGroupsViewProps {
  lang: LanguageCode;
  user: UserProfile | null;
  groups: CampusGroup[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  selectedGroupId: string | null;
  onSelectGroup: (id: string | null) => void;
  onRefreshGroups: () => Promise<void>;
  onOpenListing: (id: string) => void;
  onToggleSave: (id: string) => void;
  onNavigateSell: () => void;
  onOpenAuth: () => void;
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

export function CampusGroupsView({
  lang,
  user,
  groups,
  loading = false,
  error = null,
  onRetry,
  selectedGroupId,
  onSelectGroup,
  onRefreshGroups,
  onOpenListing,
  onToggleSave,
  onNavigateSell,
  onOpenAuth,
  onToast,
}: CampusGroupsViewProps) {
  const t = TRANSLATIONS[lang];
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [institutionName, setInstitutionName] = useState(APPROVED_INSTITUTION_DOMAINS[0]!.institutionName);
  const [province, setProvince] = useState('Punjab');
  const [city, setCity] = useState('Faisalabad');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [creating, setCreating] = useState(false);

  const [groupDetail, setGroupDetail] = useState<{
    group: CampusGroup;
    listings: BookListing[];
    requests: BookRequest[];
    members: any[];
  } | null>(null);
  const [detailError, setDetailError] = useState<{
    message: string;
    requiresVerification?: boolean;
  } | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [activeTab, setActiveTab] = useState<'buy' | 'sell' | 'free' | 'requests' | 'members'>('buy');

  const [officialEmail, setOfficialEmail] = useState('');
  const [idInstName, setIdInstName] = useState('');
  const [verifying, setVerifying] = useState(false);

  const loadGroupDetail = async (id: string) => {
    setLoadingDetail(true);
    setDetailError(null);
    setGroupDetail(null);
    try {
      const data = await apiFetch<any>(`/api/groups/${id}`);
      setGroupDetail(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setDetailError({
          message: err.message,
          requiresVerification: err.requiresVerification,
        });
      } else {
        setDetailError({ message: t.unableLoadGroups });
      }
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    if (selectedGroupId) {
      loadGroupDetail(selectedGroupId);
    } else {
      setGroupDetail(null);
      setDetailError(null);
    }
  }, [selectedGroupId, user?.id]);

  const handleCreateGroup = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (creating) return;
    setCreating(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/groups', {
        method: 'POST',
        body: JSON.stringify({ name, institutionName, province, city, description, isPrivate }),
      });
      onToast(res.message, 'success');
      setShowCreate(false);
      setName('');
      setDescription('');
      await onRefreshGroups();
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : t.unableLoadGroups, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinGroup = async (groupId: string) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    try {
      const res = await apiFetch<{ status: string; message?: string }>(`/api/groups/${groupId}/join`, {
        method: 'POST',
      });
      onToast(
        res.message || (res.status === 'approved' ? 'Joined Campus Group!' : 'Membership request sent.'),
        'success',
      );
      await onRefreshGroups();
      if (selectedGroupId === groupId) {
        await loadGroupDetail(groupId);
      }
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Unable to join Campus Group.', 'error');
    }
  };

  const handleVerifyOfficialEmail = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    setVerifying(true);
    try {
      const res = await apiFetch<{ institution: string }>('/api/verifications', {
        method: 'POST',
        body: JSON.stringify({ officialEmail }),
      });
      onToast(`Verified with ${res.institution}!`, 'success');
      if (selectedGroupId) await handleJoinGroup(selectedGroupId);
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : t.verificationFailed, 'error');
    } finally {
      setVerifying(false);
    }
  };

  const handleUploadIdDoc = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    setVerifying(true);
    try {
      const base64 = await fileToBase64(file);
      const up = await apiFetch<{ docToken: string; mime: string }>('/api/uploads', {
        method: 'POST',
        body: JSON.stringify({ fileBase64: base64, purpose: 'id_doc' }),
      });
      const res = await apiFetch<{ message: string }>('/api/verifications', {
        method: 'POST',
        body: JSON.stringify({
          docToken: up.docToken,
          docMime: up.mime,
          institutionName: idInstName || groupDetail?.group?.institutionName || 'Pakistani Campus',
          campusGroupId: selectedGroupId,
        }),
      });
      onToast(res.message, 'success');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Unable to upload verification ID.', 'error');
    } finally {
      setVerifying(false);
    }
  };

  const handleModerateMember = async (groupId: string, memberUserId: string, action: string) => {
    try {
      await apiFetch(`/api/groups/${groupId}/members/${memberUserId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      onToast(`Member updated (${action}).`, 'success');
      await loadGroupDetail(groupId);
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Moderation failed.', 'error');
    }
  };

  if (selectedGroupId) {
    if (loadingDetail) {
      return (
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="glass-panel rounded-3xl p-8 animate-pulse h-64" />
        </div>
      );
    }

    if (detailError) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-8 pb-24 sm:px-6 space-y-5">
          <button
            type="button"
            onClick={() => onSelectGroup(null)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#CBD6E2] bg-white px-4 py-2 text-xs font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5]"
          >
            <IconArrowLeft className={`h-4 w-4 text-[#2B5B84] ${lang === 'ur' ? 'rotate-180' : ''}`} stroke={1.75} />
            {t.allCampusGroupsBtn}
          </button>

          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3">
              <IconLock className="h-6 w-6 text-[#8F601A] shrink-0 mt-0.5" stroke={1.75} />
              <div>
                <h2 className="font-display text-xl font-bold text-[#1A2B3C]">{t.verifiedAccessRequired}</h2>
                <p dir="auto" className="mt-1 text-sm text-[#4B6075]">
                  {detailError.message}
                </p>
              </div>
            </div>

            {user ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 border-t border-[#D9E2EC] pt-5">
                <form onSubmit={handleVerifyOfficialEmail} className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#1A2B3C]">{t.verifyEduTitle}</h3>
                  <input
                    type="email"
                    dir="ltr"
                    value={officialEmail}
                    onChange={(e) => setOfficialEmail(e.target.value)}
                    placeholder="name@uet.edu.pk or @gcuf.edu.pk"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                  />
                  <button
                    type="submit"
                    disabled={verifying}
                    className="rounded-xl bg-[#2B5B84] px-4 py-2 text-xs font-semibold text-white hover:bg-[#204668] min-h-[40px]"
                  >
                    {t.verifyAndJoinBtn}
                  </button>
                </form>

                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#1A2B3C]">{t.encryptedIdTitle}</h3>
                  <input
                    type="text"
                    value={idInstName}
                    onChange={(e) => setIdInstName(e.target.value)}
                    placeholder={t.institutionNamePlaceholder}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm min-h-[40px]"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#CBD6E2] bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5] min-h-[42px]">
                    <IconUpload className="h-4 w-4 text-[#2B5B84]" stroke={1.75} />
                    <span>{t.uploadEncryptedIdBtn}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUploadIdDoc}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded-xl bg-[#2B5B84] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#204668]"
              >
                {t.signInToVerifyBtn}
              </button>
            )}
          </div>
        </div>
      );
    }

    if (groupDetail) {
      const { group, listings, requests, members } = groupDetail;
      const isMod = group.myMembership?.role === 'moderator' || user?.role === 'admin';
      const buyItems = listings.filter((l) => l.listingType !== 'Free/Donate' && l.pricePkr > 0);
      const freeItems = listings.filter((l) => l.listingType === 'Free/Donate' || l.pricePkr === 0);

      return (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-6xl px-4 py-8 pb-24 sm:px-6 space-y-6"
        >
          <button
            type="button"
            onClick={() => onSelectGroup(null)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#CBD6E2] bg-white px-4 py-2 text-xs font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5] min-h-[40px]"
          >
            <IconArrowLeft className={`h-4 w-4 text-[#2B5B84] ${lang === 'ur' ? 'rotate-180' : ''}`} stroke={1.75} />
            {t.allCampusGroupsBtn}
          </button>

          {/* Group Banner */}
          <div className="glass-panel rounded-3xl overflow-hidden">
            <div className="relative h-44 sm:h-52 w-full bg-[#EAF0F5]">
              <img src={group.bannerUrl} alt={group.name} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1A2B3C]/90 via-[#1A2B3C]/45 to-transparent" />
              <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-xs font-medium text-[#F3E2BA]">
                    <span dir="auto">{group.institutionName}</span> · {translateCity(group.city, lang)}
                  </p>
                  <h1 dir="auto" className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
                    {group.name}
                  </h1>
                </div>
                {group.myMembership?.status === 'approved' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#E6F2EC] border border-[#B5D3C4] px-3.5 py-2 text-xs font-semibold text-[#255B41]">
                    <IconCircleCheck className="h-4 w-4" stroke={1.85} />
                    {t.memberBadge} ({group.myMembership.role})
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleJoinGroup(group.id)}
                    className="rounded-xl bg-[#2B5B84] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#204668] min-h-[42px]"
                  >
                    {group.myMembership?.status === 'pending' ? t.approvalPendingBtn : t.joinCampusGroupBtn}
                  </button>
                )}
              </div>
            </div>
            <div className="p-6">
              <p dir="auto" className="text-sm text-[#4B6075] leading-relaxed">
                {group.description}
              </p>

              {/* 5 Group Tabs */}
              <div className="mt-6 flex flex-wrap gap-2 border-t border-[#D9E2EC] pt-5">
                {(
                  [
                    { id: 'buy', label: `${t.tabBuy} (${buyItems.length})` },
                    { id: 'sell', label: t.tabSellInGroup },
                    { id: 'free', label: `${t.tabFree} (${freeItems.length})` },
                    { id: 'requests', label: `${t.tabRequests} (${requests.length})` },
                    { id: 'members', label: `${t.tabMembers} (${members.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors min-h-[40px] ${
                      activeTab === tab.id
                        ? 'bg-[#2B5B84] text-white'
                        : 'bg-[#F4F6F8] border border-[#D9E2EC] text-[#4B6075] hover:text-[#1A2B3C] hover:bg-[#EAF0F5]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {activeTab === 'buy' && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {buyItems.length === 0 ? (
                <p className="text-sm text-[#4B6075] col-span-full glass-panel rounded-2xl p-6">
                  {t.noGroupBuyBooks}
                </p>
              ) : (
                buyItems.map((item) => (
                  <BookCard
                    key={item.id}
                    listing={item}
                    onOpen={onOpenListing}
                    onToggleSave={onToggleSave}
                    lang={lang}
                  />
                ))
              )}
            </div>
          )}

          {activeTab === 'sell' && (
            <div className="glass-panel rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1A2B3C]">
                  {t.postToGroupPrefix} <span dir="auto">{group.name}</span>
                </h3>
                <p className="mt-1 text-sm text-[#4B6075]">{t.postToGroupSub}</p>
              </div>
              <button
                type="button"
                onClick={onNavigateSell}
                className="rounded-xl bg-[#2B5B84] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#204668] whitespace-nowrap"
              >
                {t.sellOrDonateHere}
              </button>
            </div>
          )}

          {activeTab === 'free' && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {freeItems.length === 0 ? (
                <p className="text-sm text-[#4B6075] col-span-full glass-panel rounded-2xl p-6">
                  {t.noGroupFreeBooks}
                </p>
              ) : (
                freeItems.map((item) => (
                  <BookCard
                    key={item.id}
                    listing={item}
                    onOpen={onOpenListing}
                    onToggleSave={onToggleSave}
                    lang={lang}
                  />
                ))
              )}
            </div>
          )}

          {activeTab === 'requests' && (
            <div className="glass-panel rounded-2xl p-6 space-y-4">
              {requests.length === 0 ? (
                <p className="text-sm text-[#4B6075]">{t.noGroupRequests}</p>
              ) : (
                requests.map((r) => (
                  <div key={r.id} className="border-b border-[#D9E2EC] pb-3 last:border-none">
                    <h4 dir="auto" className="text-sm font-semibold text-[#1A2B3C]">
                      {r.book_name}
                    </h4>
                    <p className="text-xs text-[#4B6075] mt-1">
                      <span dir="auto">{r.subject}</span> · <span dir="auto">{r.course_info}</span> ·{' '}
                      {t.requestedByPrefix} <span dir="auto">{r.requester_name}</span>
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'members' && (
            <div className="glass-panel rounded-2xl p-6 space-y-3">
              {members.length === 0 ? (
                <p className="text-sm text-[#4B6075]">{t.joinToViewMembers}</p>
              ) : (
                members.map((m) => (
                  <div
                    key={m.user_id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9E2EC] pb-3 last:border-none"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1A2B3C] flex items-center gap-2">
                        <span dir="auto">{m.name}</span>
                        {m.verified_teacher ? (
                          <IconSchool className="h-4 w-4 text-[#8F601A]" stroke={1.75} aria-label={t.verifiedTeacher} />
                        ) : m.verified_student ? (
                          <IconShieldCheck className="h-4 w-4 text-[#2B5B84]" stroke={1.75} aria-label={t.verifiedStudent} />
                        ) : null}
                      </p>
                      <p className="text-xs text-[#4B6075]">
                        {m.role} · {m.status}
                      </p>
                    </div>

                    {isMod && m.user_id !== user?.id && (
                      <div className="flex flex-wrap gap-2">
                        {m.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleModerateMember(group.id, m.user_id, 'approve')}
                            className="rounded-lg bg-[#E6F2EC] border border-[#B5D3C4] px-2.5 py-1 text-xs font-medium text-[#255B41]"
                          >
                            {t.approve}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleModerateMember(group.id, m.user_id, 'promote_moderator')}
                          className="rounded-lg bg-[#E4EDF5] border border-[#BFD2E4] px-2.5 py-1 text-xs font-medium text-[#2B5B84]"
                        >
                          {t.makeModerator}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerateMember(group.id, m.user_id, 'mute')}
                          className="rounded-lg bg-[#F4F6F8] border border-[#D9E2EC] px-2.5 py-1 text-xs text-[#4B6075]"
                        >
                          {t.mute}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerateMember(group.id, m.user_id, 'remove')}
                          className="rounded-lg bg-[#FAEDED] border border-[#E5C1C3] px-2.5 py-1 text-xs text-[#9B3439]"
                        >
                          {t.remove}
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </motion.section>
      );
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-7xl px-4 py-8 pb-24 sm:px-6 space-y-8"
    >
      <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A2B3C]">{t.campusGroupsTitle}</h1>
          <p className="mt-1 text-sm text-[#4B6075]">{t.campusGroupsSub}</p>
        </div>
        <button
          type="button"
          onClick={() => (user ? setShowCreate((v) => !v) : onOpenAuth())}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2B5B84] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#204668] min-h-[44px] whitespace-nowrap shrink-0"
        >
          <IconPlus className="h-4 w-4" stroke={2} />
          <span>{t.createCampusGroup}</span>
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreateGroup} className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#1A2B3C]">{t.submitNewGroupTitle}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cg-name" className="block text-xs font-medium text-[#4B6075] mb-1">
                {t.groupNameLabel}
              </label>
              <input
                id="cg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.groupNamePlaceholder}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
            </div>
            <div>
              <label htmlFor="cg-institution" className="block text-xs font-medium text-[#4B6075] mb-1">
                {t.institutionLabel}
              </label>
              <input
                id="cg-institution"
                type="text"
                list="approved-inst-list"
                required
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
              <datalist id="approved-inst-list">
                {APPROVED_INSTITUTION_DOMAINS.map((d) => (
                  <option key={d.domain} value={d.institutionName} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="cg-province" className="block text-xs font-medium text-[#4B6075] mb-1">
                {t.provinceLabel}
              </label>
              <select
                id="cg-province"
                value={province}
                onChange={(e) => {
                  const next = e.target.value;
                  setProvince(next);
                  setCity(PAKISTAN_LOCATIONS.find((p) => p.province === next)?.cities[0]?.city ?? '');
                }}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              >
                {PAKISTAN_LOCATIONS.map((p) => (
                  <option key={p.province} value={p.province}>
                    {translateProvince(p.province, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cg-city" className="block text-xs font-medium text-[#4B6075] mb-1">
                {t.cityLabel}
              </label>
              <select
                id="cg-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              >
                {(PAKISTAN_LOCATIONS.find((p) => p.province === province)?.cities ?? []).map((c) => (
                  <option key={c.city} value={c.city}>
                    {translateCity(c.city, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="cg-description" className="block text-xs font-medium text-[#4B6075] mb-1">
              {t.descriptionLabel}
            </label>
            <textarea
              id="cg-description"
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.descriptionPlaceholder}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[#4B6075] cursor-pointer">
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="h-4 w-4 rounded accent-[#2B5B84]"
            />
            <span>{t.makePrivateGroupLabel}</span>
          </label>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-[#CBD6E2] px-4 py-2 text-xs font-semibold text-[#4B6075] hover:bg-[#EAF0F5]"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-[#2B5B84] px-5 py-2 text-xs font-semibold text-white hover:bg-[#204668] disabled:opacity-50"
            >
              {creating ? t.submitting : t.submitForAdminApproval}
            </button>
          </div>
        </form>
      )}

      {error && groups.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center space-y-4">
          <div className="flex items-center justify-center gap-2 text-sm text-[#9B3439]">
            <IconAlertCircle className="h-5 w-5 shrink-0" stroke={1.75} />
            <span>{translateApiError(error, lang)}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2B5B84] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#204668]"
            >
              <IconRefresh className="h-4 w-4" stroke={1.75} />
              <span>{t.tryAgain}</span>
            </button>
          )}
        </div>
      ) : loading && groups.length === 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="glass-panel rounded-2xl h-64 animate-pulse" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center">
          <IconBuildingCommunity className="mx-auto h-10 w-10 text-[#2B5B84] mb-3" stroke={1.75} />
          <p className="text-sm text-[#4B6075]">{t.noGroupsYet}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <div key={group.id} className="glass-panel rounded-2xl overflow-hidden flex flex-col">
              <div className="relative h-36 w-full bg-[#EAF0F5]">
                <img src={group.bannerUrl} alt={group.name} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1A2B3C]/65 to-transparent" />
                {group.isPrivate && (
                  <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-lg bg-white/95 border border-[#CBD6E2] px-2.5 py-1 text-xs font-medium text-[#8F601A]">
                    <IconLock className="h-3 w-3" stroke={1.75} />
                    {t.privateLabel}
                  </span>
                )}
                {group.approvalStatus === 'pending' && (
                  <span className="absolute start-3 top-3 rounded-lg bg-[#FAF3E6] border border-[#E4D1AE] px-2.5 py-1 text-xs font-semibold text-[#8F601A]">
                    {t.pendingApprovalBadge}
                  </span>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 dir="auto" className="font-display text-lg font-bold text-[#1A2B3C]">
                    {group.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#2B5B84] flex items-center gap-1.5 font-medium">
                    <IconBuildingCommunity className="h-3.5 w-3.5 shrink-0" stroke={1.75} />
                    <span dir="auto" className="truncate">
                      {group.institutionName}
                    </span>
                  </p>
                  <p dir="auto" className="mt-2.5 text-xs text-[#4B6075] line-clamp-2 leading-relaxed">
                    {group.description}
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-[#D9E2EC] pt-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#4B6075]">
                    <IconUsers className="h-3.5 w-3.5 text-[#2B5B84]" stroke={1.75} />
                    <span className="font-mono">{group.memberCount ?? 1}</span> · {translateCity(group.city, lang)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectGroup(group.id)}
                    className="rounded-xl bg-[#F4F6F8] border border-[#CBD6E2] px-3.5 py-2 text-xs font-semibold text-[#1A2B3C] hover:border-[#2B5B84] hover:bg-[#E4EDF5] min-h-[38px]"
                  >
                    {t.openGroup}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.section>
  );
}
