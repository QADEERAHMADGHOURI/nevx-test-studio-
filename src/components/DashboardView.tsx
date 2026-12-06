import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  IconBookmark,
  IconCircleCheck,
  IconLogout,
  IconSchool,
  IconShieldCheck,
  IconTrash,
  IconUpload,
} from '@tabler/icons-react';
import { motion } from 'motion/react';
import { apiFetch, ApiError, fileToBase64 } from '../lib/api';
import {
  PAKISTAN_LOCATIONS,
  TRANSLATIONS,
  translateApiError,
  translateCity,
  type LanguageCode,
} from '../lib/pakistanData';
import { formatPricePkr } from '../lib/security';
import type { BookListing, BookRequest, PageView, ReservationItem, UserProfile } from '../types/marketplace';
import { BookCard } from './BookCard';

interface DashboardViewProps {
  lang: LanguageCode;
  user: UserProfile | null;
  initialTab?: 'listings' | 'saved' | 'reservations' | 'requests' | 'groups' | 'profile';
  onOpenAuth: () => void;
  onRefreshUser: () => Promise<void>;
  onOpenListing: (id: string) => void;
  onToggleSave: (id: string) => void;
  onNavigate: (page: PageView) => void;
  onOpenGroup: (id: string) => void;
  onOpenPrivacy: () => void;
  onLogout: () => Promise<void>;
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

export function DashboardView({
  lang,
  user,
  initialTab = 'listings',
  onOpenAuth,
  onRefreshUser,
  onOpenListing,
  onToggleSave,
  onNavigate,
  onOpenGroup,
  onOpenPrivacy,
  onLogout,
  onToast,
}: DashboardViewProps) {
  const t = TRANSLATIONS[lang];
  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [myListings, setMyListings] = useState<BookListing[]>([]);
  const [savedBooks, setSavedBooks] = useState<BookListing[]>([]);
  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  const [myRequests, setMyRequests] = useState<BookRequest[]>([]);
  const [myGroups, setMyGroups] = useState<any[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<any[]>([]);
  const [myVerifications, setMyVerifications] = useState<any[]>([]);

  const [name, setName] = useState(user?.name || '');
  const [city, setCity] = useState(user?.city || 'Faisalabad');
  const [area, setArea] = useState(user?.area || 'Peoples Colony');
  const [savingProfile, setSavingProfile] = useState(false);

  const [eduEmail, setEduEmail] = useState('');
  const [instName, setInstName] = useState('');
  const [roleRequested, setRoleRequested] = useState<'student' | 'teacher'>('student');
  const [verifying, setVerifying] = useState(false);

  const [otpCode, setOtpCode] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setTimeout(() => setOtpCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [otpCooldown]);

  const loadDashboard = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [dash, resData] = await Promise.all([
        apiFetch<any>('/api/dashboard'),
        apiFetch<{ reservations: ReservationItem[] }>('/api/reservations'),
      ]);
      setMyListings(dash.myListings || []);
      setSavedBooks(dash.savedBooks || []);
      setMyRequests(dash.myRequests || []);
      setMyGroups(dash.myGroups || []);
      setBlockedUsers(dash.blockedUsers || []);
      setMyVerifications(dash.myVerifications || []);
      setReservations(resData.reservations || []);
      setName(user.name);
      setCity(user.city);
      setArea(user.area);
    } catch (err) {
      onToast(err instanceof ApiError ? translateApiError(err.message, lang) : t.loadErrorBanner, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user?.id]);

  if (!user) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-12 pb-24 sm:px-6">
        <div className="glass-panel rounded-3xl p-8 text-center">
          <IconBookmark className="mx-auto h-10 w-10 text-[#2B5B84] mb-3" stroke={1.75} />
          <h1 className="font-display text-2xl font-bold text-[#1A2B3C]">{t.dashSignInTitle}</h1>
          <p className="mt-2 text-sm text-[#4B6075]">{t.dashSignInSub}</p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-6 rounded-xl bg-[#2B5B84] px-6 py-3 text-sm font-semibold text-white hover:bg-[#204668]"
          >
            {t.dashSignInCta}
          </button>
        </div>
      </section>
    );
  }

  const allCities = PAKISTAN_LOCATIONS.flatMap((p) => p.cities.map((c) => c.city));

  const updateListingStatus = async (id: string, status: string) => {
    try {
      if (status === 'deleted') {
        await apiFetch(`/api/listings/${id}`, { method: 'DELETE' });
      } else {
        await apiFetch(`/api/listings/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      }
      onToast(
        lang === 'ur' ? 'اشتہار کی حالت اپ ڈیٹ ہو گئی۔' : `Listing marked ${status}.`,
        'success',
      );
      await loadDashboard();
    } catch (err) {
      onToast(err instanceof ApiError ? translateApiError(err.message, lang) : t.loadErrorBanner, 'error');
    }
  };

  const handleReservationAction = async (id: string, action: 'approve' | 'decline' | 'given' | 'cancel') => {
    try {
      await apiFetch(`/api/reservations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      onToast(
        lang === 'ur' ? 'ریزرویشن اپ ڈیٹ ہو گئی۔' : `Reservation updated (${action}).`,
        'success',
      );
      await loadDashboard();
    } catch (err) {
      onToast(err instanceof ApiError ? translateApiError(err.message, lang) : t.loadErrorBanner, 'error');
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name, city, area }),
      });
      await onRefreshUser();
      onToast(lang === 'ur' ? 'پروفائل کی ترتیبات محفوظ ہو گئیں۔' : 'Profile settings saved.', 'success');
    } catch (err) {
      onToast(err instanceof ApiError ? translateApiError(err.message, lang) : t.loadErrorBanner, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleEduVerify = async (e: FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    try {
      const res = await apiFetch<{ institution: string }>('/api/verifications', {
        method: 'POST',
        body: JSON.stringify({ officialEmail: eduEmail, roleRequested }),
      });
      await onRefreshUser();
      onToast(
        lang === 'ur' ? `${res.institution} کے ساتھ تصدیق مکمل ہو گئی!` : `Verified with ${res.institution}!`,
        'success',
      );
      setEduEmail('');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : t.verificationFailed, 'error');
    } finally {
      setVerifying(false);
    }
  };

  const handleIdUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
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
          institutionName: instName,
          roleRequested,
        }),
      });
      onToast(res.message, 'success');
      await loadDashboard();
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : t.verificationFailed, 'error');
    } finally {
      setVerifying(false);
    }
  };

  const handleRequestOtp = async () => {
    const identifier = user.phone || user.email;
    if (!identifier || otpCooldown > 0) return;
    try {
      const res = await apiFetch<{ message: string; resendAvailableInSec: number }>('/api/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ identifier, purpose: 'verify' }),
      });
      setOtpCooldown(res.resendAvailableInSec || 60);
      onToast(res.message, 'success');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : t.resendFailed, 'error');
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    const identifier = user.phone || user.email;
    if (!identifier) return;
    try {
      await apiFetch('/api/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ identifier, purpose: 'verify', code: otpCode }),
      });
      setOtpCode('');
      await onRefreshUser();
      onToast(lang === 'ur' ? 'اکاؤنٹ او ٹی پی کی تصدیق ہو گئی!' : 'Account OTP verified!', 'success');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : t.verificationFailed, 'error');
    }
  };

  const handleUnblock = async (targetUserId: string) => {
    await apiFetch('/api/blocks', { method: 'POST', body: JSON.stringify({ targetUserId }) });
    onToast(lang === 'ur' ? 'صارف کو ان بلاک کر دیا گیا۔' : 'User unblocked.', 'success');
    await loadDashboard();
  };

  const handleDeleteAccount = async () => {
    try {
      const res = await apiFetch<{ message: string }>('/api/profile', { method: 'DELETE' });
      onToast(res.message, 'success');
      await onRefreshUser();
      onNavigate('home');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : t.loadErrorBanner, 'error');
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-7xl px-4 py-8 pb-24 sm:px-6 space-y-6"
    >
      {/* Profile Summary Header */}
      <div className="glass-panel rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-[#1A2B3C]" dir="auto">
              {user.name}
            </h1>
            {user.verified_teacher ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF3E6] border border-[#E4D1AE] px-2.5 py-0.5 text-xs font-semibold text-[#8F601A]">
                <IconSchool className="h-3.5 w-3.5" stroke={1.75} />
                {t.verifiedTeacher}
              </span>
            ) : user.verified_student ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#E4EDF5] border border-[#BFD2E4] px-2.5 py-0.5 text-xs font-semibold text-[#2B5B84]">
                <IconShieldCheck className="h-3.5 w-3.5" stroke={1.75} />
                {t.verifiedStudent}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-[#4B6075]">
            <span dir="ltr">{user.email || user.phone}</span> · {translateCity(user.city, lang)},{' '}
            <span dir="auto">{user.area}</span>
            {user.institution ? (
              <>
                {' '}
                · <span dir="auto">{user.institution}</span>
              </>
            ) : null}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="rounded-xl bg-[#2B5B84] px-4 py-2 text-xs font-semibold text-white hover:bg-[#204668] min-h-[40px]"
            >
              {t.adminConsoleBtn}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('messages')}
            className="rounded-xl border border-[#CBD6E2] bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5] min-h-[40px]"
          >
            {t.navMessages}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5C1C3] bg-[#FAEDED] px-4 py-2 text-xs font-semibold text-[#9B3439] hover:bg-[#F3D8DA] min-h-[40px]"
          >
            <IconLogout className="h-3.5 w-3.5" stroke={1.75} />
            <span>{t.signOut}</span>
          </button>
        </div>
      </div>

      {/* Dashboard Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'listings', label: `${t.tabMyListings} (${myListings.length})` },
            { id: 'saved', label: `${t.tabSavedBooks} (${savedBooks.length})` },
            { id: 'reservations', label: `${t.tabReservations} (${reservations.length})` },
            { id: 'groups', label: `${t.tabMyGroups} (${myGroups.length})` },
            { id: 'requests', label: `${t.tabMyRequests} (${myRequests.length})` },
            { id: 'profile', label: t.tabProfileVerification },
          ] as const
        ).map((tItem) => (
          <button
            key={tItem.id}
            type="button"
            onClick={() => setTab(tItem.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold min-h-[40px] transition-colors ${
              tab === tItem.id
                ? 'bg-[#2B5B84] text-white'
                : 'bg-white border border-[#D9E2EC] text-[#4B6075] hover:text-[#1A2B3C] hover:bg-[#EAF0F5]'
            }`}
          >
            {tItem.label}
          </button>
        ))}
      </div>

      {loading && <p className="text-xs text-[#4B6075]">{t.refreshingDash}</p>}

      {tab === 'listings' && (
        <div className="space-y-4">
          {myListings.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center">
              <p className="text-sm text-[#4B6075]">{t.noPostedListings}</p>
              <button
                type="button"
                onClick={() => onNavigate('sell')}
                className="mt-4 rounded-xl bg-[#2B5B84] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#204668]"
              >
                {t.sellOrDonateBookBtn}
              </button>
            </div>
          ) : (
            myListings.map((item) => (
              <div
                key={item.id}
                className="glass-panel rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.photos?.[0]}
                    alt={item.title}
                    className="h-16 w-16 rounded-xl object-cover shrink-0 border border-[#D9E2EC]"
                  />
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenListing(item.id)}
                      dir="auto"
                      className="font-display text-base font-semibold text-[#1A2B3C] hover:text-[#2B5B84] text-start"
                    >
                      {item.title}
                    </button>
                    <p className="font-mono text-xs text-[#4B6075] mt-0.5">
                      <span dir="ltr">{formatPricePkr(item.pricePkr, item.listingType, t.freeBadge)}</span> ·{' '}
                      {t.statusLabel} <strong className="text-[#8F601A] uppercase">{item.status}</strong> ·{' '}
                      {translateCity(item.city, lang)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {item.status !== 'sold' && item.listingType === 'For Sale' && (
                    <button
                      type="button"
                      onClick={() => updateListingStatus(item.id, 'sold')}
                      className="rounded-lg bg-[#E6F2EC] border border-[#B5D3C4] px-3 py-1.5 text-xs font-medium text-[#255B41]"
                    >
                      {t.markSold}
                    </button>
                  )}
                  {item.status !== 'given' && item.listingType === 'Free/Donate' && (
                    <button
                      type="button"
                      onClick={() => updateListingStatus(item.id, 'given')}
                      className="rounded-lg bg-[#E6F2EC] border border-[#B5D3C4] px-3 py-1.5 text-xs font-medium text-[#255B41]"
                    >
                      {t.markGiven}
                    </button>
                  )}
                  {item.status !== 'exchanged' && item.listingType === 'Exchange' && (
                    <button
                      type="button"
                      onClick={() => updateListingStatus(item.id, 'exchanged')}
                      className="rounded-lg bg-[#E4EDF5] border border-[#BFD2E4] px-3 py-1.5 text-xs font-medium text-[#2B5B84]"
                    >
                      {t.markExchanged}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateListingStatus(item.id, item.status === 'paused' ? 'active' : 'paused')}
                    className="rounded-lg bg-[#F4F6F8] border border-[#D9E2EC] px-3 py-1.5 text-xs font-medium text-[#4B6075] hover:text-[#1A2B3C]"
                  >
                    {item.status === 'paused' ? t.resume : t.pause}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateListingStatus(item.id, 'deleted')}
                    className="rounded-lg bg-[#FAEDED] border border-[#E5C1C3] px-3 py-1.5 text-xs font-medium text-[#9B3439]"
                  >
                    {t.deleteLabel}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'saved' && (
        <div>
          {savedBooks.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#4B6075]">{t.noSavedBooks}</div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {savedBooks.map((b) => (
                <BookCard
                  key={b.id}
                  listing={b}
                  onOpen={onOpenListing}
                  onToggleSave={async (id) => {
                    await onToggleSave(id);
                    await loadDashboard();
                  }}
                  freeLabel={t.freeBadge}
                  lang={lang}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'reservations' && (
        <div className="space-y-4">
          {reservations.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#4B6075]">{t.noReservations}</div>
          ) : (
            reservations.map((r) => {
              const amSeller = r.seller_id === user.id;
              return (
                <div
                  key={r.id}
                  className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1A2B3C]" dir="auto">
                      {r.listing_title}
                    </p>
                    <p className="text-xs text-[#4B6075] mt-1">
                      {amSeller ? (
                        <>
                          {t.requestedByPrefix} <span dir="auto">{r.buyer_name}</span>
                        </>
                      ) : (
                        <>
                          {t.donorPrefix} <span dir="auto">{r.seller_name}</span>
                        </>
                      )}{' '}
                      · {t.meetupPrefix} <span dir="auto">{r.meetup_spot}</span>
                    </p>
                    <p className="font-mono text-xs text-[#8F601A] mt-1 uppercase font-semibold">
                      {t.statusLabel} {r.status}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {amSeller && r.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleReservationAction(r.id, 'approve')}
                          className="rounded-lg bg-[#2E6B4E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#255940]"
                        >
                          {t.approve}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReservationAction(r.id, 'decline')}
                          className="rounded-lg bg-[#FAEDED] border border-[#E5C1C3] px-3 py-1.5 text-xs text-[#9B3439]"
                        >
                          {t.decline}
                        </button>
                      </>
                    )}
                    {amSeller && (r.status === 'pending' || r.status === 'approved') && (
                      <button
                        type="button"
                        onClick={() => handleReservationAction(r.id, 'given')}
                        className="rounded-lg bg-[#2B5B84] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#204668]"
                      >
                        {t.markGiven}
                      </button>
                    )}
                    {!amSeller && (r.status === 'pending' || r.status === 'approved') && (
                      <button
                        type="button"
                        onClick={() => handleReservationAction(r.id, 'cancel')}
                        className="rounded-lg bg-[#F4F6F8] border border-[#D9E2EC] px-3 py-1.5 text-xs text-[#4B6075]"
                      >
                        {t.cancelReservation}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'groups' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {myGroups.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#4B6075] col-span-full">
              {t.noJoinedGroups}
            </div>
          ) : (
            myGroups.map((g) => (
              <div key={g.id} className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-display text-base font-semibold text-[#1A2B3C]" dir="auto">
                    {g.name}
                  </p>
                  <p className="text-xs text-[#4B6075] mt-0.5" dir="auto">
                    {g.institution_name} · {g.member_role} ({g.member_status})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenGroup(g.id)}
                  className="rounded-xl bg-[#F4F6F8] border border-[#CBD6E2] px-3.5 py-2 text-xs font-semibold text-[#1A2B3C] hover:bg-[#E4EDF5]"
                >
                  {t.open}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'requests' && (
        <div className="space-y-3">
          {myRequests.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#4B6075]">{t.noMyRequests}</div>
          ) : (
            myRequests.map((r) => (
              <div key={r.id} className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#1A2B3C]" dir="auto">
                    {r.book_name}
                  </p>
                  <p className="text-xs text-[#4B6075]" dir="auto">
                    {r.subject} · {r.course_info} · {r.status}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'profile' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Edit Profile */}
          <form onSubmit={handleSaveProfile} className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#1A2B3C]">{t.profileSettingsTitle}</h2>
            <div>
              <label htmlFor="dash-full-name" className="block text-xs text-[#4B6075] mb-1">
                {t.fullNameLabel}
              </label>
              <input
                id="dash-full-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                dir="auto"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="dash-city" className="block text-xs text-[#4B6075] mb-1">
                  {t.cityLabel}
                </label>
                <select
                  id="dash-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2.5 text-sm min-h-[42px]"
                >
                  {allCities.map((c) => (
                    <option key={c} value={c}>
                      {translateCity(c, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="dash-area" className="block text-xs text-[#4B6075] mb-1">
                  {t.areaColonyLabel}
                </label>
                <input
                  id="dash-area"
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  dir="auto"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-xl bg-[#2B5B84] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#204668]"
            >
              {savingProfile ? t.saving : t.saveProfile}
            </button>

            {/* OTP Verification Status */}
            <div className="border-t border-[#D9E2EC] pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1A2B3C]">{t.contactOtpStatus}</span>
                {user.otp_verified ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#255B41]">
                    <IconCircleCheck className="h-3.5 w-3.5" stroke={1.85} />
                    {t.verified}
                  </span>
                ) : (
                  <span className="text-xs font-medium text-[#8F601A]">{t.pendingOtpVerification}</span>
                )}
              </div>
              {!user.otp_verified && (
                <div className="space-y-2.5">
                  <p className="text-xs text-[#4B6075]">{t.enterOtpPrompt}</p>
                  <form onSubmit={handleVerifyOtp} className="flex gap-2">
                    <input
                      type="text"
                      aria-label={t.enterOtpPrompt}
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder={t.sixDigitPlaceholder}
                      dir="ltr"
                      className="glass-input flex-1 rounded-xl px-3 py-2 text-sm font-mono min-h-[40px]"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#2B5B84] px-4 py-2 text-xs font-semibold text-white hover:bg-[#204668]"
                    >
                      {t.verifyBtn}
                    </button>
                  </form>
                  <button
                    type="button"
                    disabled={otpCooldown > 0}
                    onClick={handleRequestOtp}
                    className="text-xs font-medium text-[#2B5B84] hover:underline disabled:text-[#6B7E91]"
                  >
                    {otpCooldown > 0 ? `${t.resendCodeIn} ${otpCooldown}s` : t.sendVerificationCode}
                  </button>
                </div>
              )}
            </div>
          </form>

          {/* Campus / Teacher Verification + Privacy & Deletion */}
          <div className="glass-panel rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#1A2B3C]">{t.campusVerificationTitle}</h2>
            <div className="flex gap-2">
              {(['student', 'teacher'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleRequested(r)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                    roleRequested === r
                      ? 'bg-[#2B5B84] text-white'
                      : 'bg-[#F4F6F8] border border-[#D9E2EC] text-[#4B6075]'
                  }`}
                >
                  {t.verifyAsPrefix} {r === 'student' ? t.studentWord : t.teacherWord}
                </button>
              ))}
            </div>

            <form onSubmit={handleEduVerify} className="space-y-2.5">
              <label htmlFor="dash-edu-email" className="block text-xs text-[#4B6075]">
                {t.option1EduLabel}
              </label>
              <div className="flex gap-2">
                <input
                  id="dash-edu-email"
                  type="email"
                  value={eduEmail}
                  onChange={(e) => setEduEmail(e.target.value)}
                  placeholder="you@gcuf.edu.pk"
                  dir="ltr"
                  className="glass-input flex-1 rounded-xl px-3.5 py-2 text-sm min-h-[40px]"
                />
                <button
                  type="submit"
                  disabled={verifying}
                  className="rounded-xl bg-[#2B5B84] px-4 py-2 text-xs font-semibold text-white hover:bg-[#204668]"
                >
                  {t.verifyBtn}
                </button>
              </div>
            </form>

            <div className="space-y-2.5 border-t border-[#D9E2EC] pt-4">
              <label htmlFor="dash-inst-name" className="block text-xs text-[#4B6075]">
                {t.option2IdLabel}
              </label>
              <input
                id="dash-inst-name"
                type="text"
                value={instName}
                onChange={(e) => setInstName(e.target.value)}
                placeholder={t.instInputPlaceholder}
                dir="auto"
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm min-h-[40px]"
              />
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#CBD6E2] bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5] min-h-[42px]">
                <IconUpload className="h-4 w-4 text-[#2B5B84]" stroke={1.75} />
                <span>{t.uploadIdPhoto}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleIdUpload}
                  className="sr-only"
                />
              </label>
              {myVerifications.map((v) => (
                <p key={v.id} className="text-xs text-[#4B6075]" dir="auto">
                  {v.institution_name} ({v.role_requested}) — <strong className="text-[#8F601A]">{v.status}</strong>
                </p>
              ))}
            </div>

            {blockedUsers.length > 0 && (
              <div className="border-t border-[#D9E2EC] pt-4 space-y-2">
                <h3 className="text-xs font-semibold text-[#1A2B3C]">{t.blockedAccountsTitle}</h3>
                {blockedUsers.map((b) => (
                  <div key={b.blocked_id} className="flex items-center justify-between text-xs text-[#4B6075]">
                    <span dir="auto">{b.name}</span>
                    <button
                      type="button"
                      onClick={() => handleUnblock(b.blocked_id)}
                      className="text-[#2B5B84] font-medium hover:underline"
                    >
                      {t.unblock}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-[#D9E2EC] pt-4 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={onOpenPrivacy} className="text-xs font-medium text-[#2B5B84] underline">
                {t.privacyPolicyLink}
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5C1C3] bg-[#FAEDED] px-3.5 py-2 text-xs font-semibold text-[#9B3439] hover:bg-[#F3D8DA]"
              >
                <IconTrash className="h-3.5 w-3.5" stroke={1.75} />
                <span>{t.deleteAccountBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.section>
  );
}
