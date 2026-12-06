import { useEffect, useState } from 'react';
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconBan,
  IconBookmark,
  IconBuildingCommunity,
  IconFlag,
  IconMapPin,
  IconMessageCircle,
  IconPhone,
  IconSchool,
  IconShieldCheck,
} from '@tabler/icons-react';
import { AnimatePresence, motion } from 'motion/react';
import { apiFetch, ApiError } from '../lib/api';
import {
  TRANSLATIONS,
  translateApiError,
  translateCategory,
  translateCity,
  translateCondition,
  translateListingType,
  translateProvince,
  type LanguageCode,
} from '../lib/pakistanData';
import { formatPricePkr } from '../lib/security';
import type { BookListing, UserProfile } from '../types/marketplace';
import { BookCard } from './BookCard';

interface BookDetailViewProps {
  listingId: string;
  lang: LanguageCode;
  user: UserProfile | null;
  onBack: () => void;
  onOpenListing: (id: string) => void;
  onOpenAuth: () => void;
  onStartChat: (sellerId: string, sellerName: string, listingId: string) => void;
  onToggleSave: (id: string) => void;
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

export function BookDetailView({
  listingId,
  lang,
  user,
  onBack,
  onOpenListing,
  onOpenAuth,
  onStartChat,
  onToggleSave,
  onToast,
}: BookDetailViewProps) {
  const t = TRANSLATIONS[lang];
  const [listing, setListing] = useState<BookListing | null>(null);
  const [related, setRelated] = useState<BookListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const [revealedPhone, setRevealedPhone] = useState<string | null>(null);
  const [contactLoading, setContactLoading] = useState(false);

  const [reserveOpen, setReserveOpen] = useState(false);
  const [meetupSpot, setMeetupSpot] = useState('Main Campus Library Entrance');
  const [reserveNote, setReserveNote] = useState('');
  const [reserving, setReserving] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Suspicious or misleading listing');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);

  const loadDetail = async () => {
    setLoading(true);
    setError(null);
    setRevealedPhone(null);
    setActivePhotoIdx(0);
    try {
      const data = await apiFetch<{ listing: BookListing; related: BookListing[] }>(`/api/listings/${listingId}`);
      setListing(data.listing);
      setRelated(data.related);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.listingUnavailable);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [listingId, user?.id]);

  const handleContactSeller = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!listing || contactLoading) return;
    setContactLoading(true);
    try {
      const res = await apiFetch<{ phone: string; safetyNotice: string }>(`/api/listings/${listing.id}/contact`, {
        method: 'POST',
      });
      setRevealedPhone(res.phone);
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Unable to reveal seller contact.', 'error');
    } finally {
      setContactLoading(false);
    }
  };

  const handleReserve = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!listing || reserving) return;
    setReserving(true);
    try {
      await apiFetch(`/api/listings/${listing.id}/reserve`, {
        method: 'POST',
        body: JSON.stringify({ meetupSpot, note: reserveNote }),
      });
      setReserveOpen(false);
      onToast('Free book reserved! Waiting for donor approval.', 'success');
      await loadDetail();
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Unable to reserve book.', 'error');
    } finally {
      setReserving(false);
    }
  };

  const handleReport = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!listing || reporting) return;
    setReporting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'listing',
          targetId: listing.id,
          reason: reportReason,
          details: reportDetails,
        }),
      });
      setReportOpen(false);
      setReportDetails('');
      onToast(res.message, 'success');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Unable to submit report.', 'error');
    } finally {
      setReporting(false);
    }
  };

  const handleBlockSeller = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!listing) return;
    try {
      await apiFetch('/api/blocks', {
        method: 'POST',
        body: JSON.stringify({ targetUserId: listing.sellerId }),
      });
      onToast(`Blocked ${listing.sellerName}. Their listings and messages are now hidden.`, 'success');
      onBack();
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Unable to block user.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="glass-panel rounded-3xl p-8 animate-pulse space-y-6">
          <div className="h-8 w-40 rounded bg-[#E4ECF3]" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 aspect-[4/3] rounded-2xl bg-[#E4ECF3]" />
            <div className="lg:col-span-5 space-y-4">
              <div className="h-8 w-3/4 rounded bg-[#D9E2EC]" />
              <div className="h-6 w-1/3 rounded bg-[#E4ECF3]" />
              <div className="h-24 w-full rounded bg-[#E4ECF3]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="glass-panel rounded-3xl p-8 text-center">
          <p className="text-sm text-[#9B3439]">{error ? translateApiError(error, lang) : t.listingUnavailable}</p>
          <button
            type="button"
            onClick={onBack}
            className="mt-5 rounded-xl bg-[#2B5B84] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#204668]"
          >
            {t.goBack}
          </button>
        </div>
      </div>
    );
  }

  const isFree = listing.listingType === 'Free/Donate' || listing.pricePkr === 0;
  const isOwner = user?.id === listing.sellerId;
  const photos = listing.photos?.length ? listing.photos : [];

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-6xl px-4 py-8 pb-24 sm:px-6 space-y-10"
    >
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-xl border border-[#CBD6E2] bg-white px-4 py-2 text-xs font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5] min-h-[40px]"
      >
        <IconArrowLeft className={`h-4 w-4 text-[#2B5B84] ${lang === 'ur' ? 'rotate-180' : ''}`} stroke={1.75} />
        <span>{t.backToBooks}</span>
      </button>

      <div className="glass-panel rounded-3xl p-5 sm:p-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Image Gallery */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#D9E2EC] bg-[#EAF0F5]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={photos[activePhotoIdx] || 'fallback'}
                  src={photos[activePhotoIdx]}
                  alt={listing.title}
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.4 }}
                  transition={{ duration: 0.2 }}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </AnimatePresence>
              {isFree && (
                <span className="glass-free-badge absolute start-4 top-4 rounded-xl px-3 py-1.5 font-mono text-xs font-bold">
                  {t.freeBadge}
                </span>
              )}
            </div>

            {photos.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {photos.map((p, idx) => (
                  <button
                    key={`${p}-${idx}`}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                      idx === activePhotoIdx ? 'border-[#2B5B84]' : 'border-[#D9E2EC] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={p} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Purchase / Contact Module */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div>
              <p className="font-mono text-xs font-medium text-[#2B5B84]">
                {translateCategory(listing.category, lang)} · {translateCondition(listing.condition, lang)} ·{' '}
                {translateListingType(listing.listingType, lang)}
              </p>
              <h1 dir="auto" className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#1A2B3C] leading-tight">
                {listing.title}
              </h1>
              <p className="mt-1.5 text-sm text-[#4B6075]">
                {t.byAuthor} <span dir="auto">{listing.author}</span>
              </p>

              <div className="mt-4 flex items-baseline gap-3">
                <span
                  dir="ltr"
                  className={`font-mono tabular-nums text-2xl font-bold ${
                    isFree ? 'text-[#255B41]' : 'text-[#1A2B3C]'
                  }`}
                >
                  {formatPricePkr(listing.pricePkr, listing.listingType, t.freeBadge)}
                </span>
                <span className="font-mono text-xs text-[#6B7E91]">
                  {t.postedLabel}{' '}
                  {new Date(listing.createdAt).toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-PK', {
                    dateStyle: 'medium',
                  })}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-2 text-sm text-[#1A2B3C]">
                <IconMapPin className="h-4 w-4 text-[#8F601A] shrink-0" stroke={1.75} />
                <span>
                  {translateCity(listing.city, lang)}, {listing.area} ({translateProvince(listing.province, lang)})
                </span>
              </div>

              {listing.groupName && (
                <div className="mt-2 flex items-center gap-2 font-mono text-xs font-medium text-[#2B5B84]">
                  <IconBuildingCommunity className="h-4 w-4 text-[#2B5B84] shrink-0" stroke={1.75} />
                  <span>
                    {t.campusGroupPrefix} <span dir="auto">{listing.groupName}</span>
                  </span>
                </div>
              )}

              <p dir="auto" className="mt-5 text-sm leading-relaxed text-[#4B6075] border-t border-[#D9E2EC] pt-4">
                {listing.description}
              </p>

              {/* Seller Profile Snippet */}
              <div className="mt-5 rounded-2xl bg-[#F4F6F8] border border-[#D9E2EC] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#4B6075]">{t.postedBy}</p>
                    <p className="text-sm font-semibold text-[#1A2B3C] flex items-center gap-1.5">
                      <span dir="auto">{listing.sellerName}</span>
                      {listing.sellerVerifiedTeacher && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#FAF3E6] border border-[#E4D1AE] px-1.5 py-0.5 text-[11px] font-semibold text-[#8F601A]">
                          <IconSchool className="h-3 w-3" stroke={1.75} />
                          {t.verifiedTeacher}
                        </span>
                      )}
                      {!listing.sellerVerifiedTeacher && listing.sellerVerifiedStudent && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#E4EDF5] border border-[#BFD2E4] px-1.5 py-0.5 text-[11px] font-semibold text-[#2B5B84]">
                          <IconShieldCheck className="h-3 w-3" stroke={1.75} />
                          {t.verifiedStudent}
                        </span>
                      )}
                    </p>
                    {listing.sellerInstitution && (
                      <p dir="auto" className="mt-1 text-xs text-[#4B6075]">
                        {listing.sellerInstitution}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              {revealedPhone && (
                <div className="rounded-xl border border-[#B5D3C4] bg-[#E6F2EC] p-3.5">
                  <p className="text-xs font-medium text-[#255B41]">{t.sellerPhoneNumber}</p>
                  <p dir="ltr" className="mt-0.5 font-mono text-lg font-bold text-[#1A2B3C]">
                    {revealedPhone}
                  </p>
                </div>
              )}

              {isFree && !isOwner && (
                <div>
                  {listing.activeReservation ? (
                    <div className="rounded-xl border border-[#E4D1AE] bg-[#FAF3E6] px-4 py-3 text-xs font-medium text-[#8F601A]">
                      {listing.activeReservation.isMine
                        ? `${t.reservationMinePrefix} ${listing.activeReservation.status}`
                        : t.reservationBusy}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => (user ? setReserveOpen((v) => !v) : onOpenAuth())}
                      className="w-full rounded-xl bg-[#2E6B4E] px-4 py-3 text-sm font-semibold text-white hover:bg-[#255940] transition min-h-[46px]"
                    >
                      {t.reserveFreeBook}
                    </button>
                  )}
                </div>
              )}

              {reserveOpen && (
                <div className="rounded-2xl border border-[#B5D3C4] bg-[#F4F8F6] p-4 space-y-3">
                  <label className="block text-xs font-medium text-[#4B6075]">
                    {t.meetupLocationLabel}
                    <input
                      type="text"
                      value={meetupSpot}
                      onChange={(e) => setMeetupSpot(e.target.value)}
                      className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
                    />
                  </label>
                  <label className="block text-xs font-medium text-[#4B6075]">
                    {t.reserveNoteLabel}
                    <input
                      type="text"
                      value={reserveNote}
                      onChange={(e) => setReserveNote(e.target.value)}
                      placeholder={t.reserveNotePlaceholder}
                      className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={reserving}
                    onClick={handleReserve}
                    className="w-full rounded-xl bg-[#2E6B4E] py-2.5 text-xs font-semibold text-white hover:bg-[#255940] disabled:opacity-50 min-h-[42px]"
                  >
                    {reserving ? t.submittingReservation : t.confirmFreeReservation}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={contactLoading}
                  onClick={handleContactSeller}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2B5B84] px-4 py-3 text-sm font-semibold text-white hover:bg-[#204668] disabled:opacity-50 transition min-h-[44px]"
                >
                  <IconPhone className="h-4 w-4" stroke={1.85} />
                  <span>{contactLoading ? t.checking : t.contactSeller}</span>
                </button>

                {!isOwner && (
                  <button
                    type="button"
                    onClick={() =>
                      user
                        ? onStartChat(listing.sellerId, listing.sellerName, listing.id)
                        : onOpenAuth()
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD6E2] bg-[#F8FAFC] px-4 py-3 text-sm font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5] transition min-h-[44px]"
                  >
                    <IconMessageCircle className="h-4 w-4 text-[#2B5B84]" stroke={1.75} />
                    <span>{t.chatWithSeller}</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggleSave(listing.id)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#CBD6E2] bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5] min-h-[42px]"
                >
                  <IconBookmark
                    className={`h-4 w-4 ${listing.isSaved ? 'text-[#2B5B84]' : 'text-[#4B6075]'}`}
                    fill={listing.isSaved ? 'currentColor' : 'none'}
                    stroke={1.75}
                  />
                  <span>{listing.isSaved ? t.savedBook : t.saveBook}</span>
                </button>

                {!isOwner && (
                  <>
                    <button
                      type="button"
                      onClick={() => (user ? setReportOpen((v) => !v) : onOpenAuth())}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#CBD6E2] bg-[#F8FAFC] px-3 py-2.5 text-xs font-medium text-[#4B6075] hover:text-[#1A2B3C] hover:bg-[#EAF0F5] min-h-[42px]"
                    >
                      <IconFlag className="h-3.5 w-3.5 text-[#B34248]" stroke={1.75} />
                      <span>{t.reportListing}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleBlockSeller}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#CBD6E2] bg-[#F8FAFC] px-3 py-2.5 text-xs font-medium text-[#4B6075] hover:text-[#1A2B3C] hover:bg-[#EAF0F5] min-h-[42px]"
                    >
                      <IconBan className="h-3.5 w-3.5 text-[#4B6075]" stroke={1.75} />
                      <span>{t.blockUser}</span>
                    </button>
                  </>
                )}
              </div>

              {reportOpen && (
                <div className="rounded-2xl border border-[#E5C1C3] bg-[#FAEDED] p-4 space-y-3">
                  <label className="block text-xs font-medium text-[#4B6075]">
                    {t.reasonForReport}
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-xs min-h-[40px]"
                    >
                      <option value="Suspicious or misleading listing">{t.reportReason1}</option>
                      <option value="Scam or advance payment demand">{t.reportReason2}</option>
                      <option value="Inappropriate or fake content">{t.reportReason3}</option>
                      <option value="Already sold / spam">{t.reportReason4}</option>
                    </select>
                  </label>
                  <textarea
                    rows={2}
                    aria-label={t.reportDetailsPlaceholder}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder={t.reportDetailsPlaceholder}
                    className="glass-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={reporting}
                    onClick={handleReport}
                    className="w-full rounded-xl bg-[#B34248] py-2 text-xs font-semibold text-white hover:bg-[#99353B] disabled:opacity-50 min-h-[40px]"
                  >
                    {reporting ? t.sending : t.submitReport}
                  </button>
                </div>
              )}

              {/* Mandatory Safety Notice */}
              <div className="rounded-xl border border-[#E4D1AE] bg-[#FAF3E6] px-3.5 py-3 flex items-start gap-2.5">
                <IconAlertTriangle className="h-4 w-4 text-[#8F601A] shrink-0 mt-0.5" stroke={1.75} />
                <p className="text-xs leading-relaxed text-[#4B6075]">{t.safetyMessage}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Books */}
      {related.length > 0 && (
        <div>
          <h2 className="font-display text-xl font-bold text-[#1A2B3C] mb-5">{t.relatedBooksTitle}</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <BookCard
                key={item.id}
                listing={item}
                onOpen={onOpenListing}
                onToggleSave={onToggleSave}
                freeLabel={t.freeBadge}
                lang={lang}
              />
            ))}
          </div>
        </div>
      )}
    </motion.section>
  );
}
