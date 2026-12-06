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
import { PAKISTAN_LOCATIONS } from '../lib/pakistanData';
import { formatPricePkr } from '../lib/security';
import type { BookListing, BookRequest, PageView, ReservationItem, UserProfile } from '../types/marketplace';
import { BookCard } from './BookCard';

interface DashboardViewProps {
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
      onToast(err instanceof ApiError ? err.message : 'Unable to load dashboard.', 'error');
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
          <h1 className="font-display text-2xl font-bold text-[#1A2B3C]">Student Dashboard</h1>
          <p className="mt-2 text-sm text-[#4B6075]">
            Sign in to manage your book listings, saved books, reservations, Campus Groups, and verification badges.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-6 rounded-xl bg-[#2B5B84] px-6 py-3 text-sm font-semibold text-white hover:bg-[#204668]"
          >
            Sign In / Create Account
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
      onToast(`Listing marked ${status}.`, 'success');
      await loadDashboard();
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Unable to update listing.', 'error');
    }
  };

  const handleReservationAction = async (id: string, action: 'approve' | 'decline' | 'given' | 'cancel') => {
    try {
      await apiFetch(`/api/reservations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      onToast(`Reservation updated (${action}).`, 'success');
      await loadDashboard();
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Unable to update reservation.', 'error');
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
      onToast('Profile settings saved.', 'success');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Unable to update profile.', 'error');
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
      onToast(`Verified with ${res.institution}!`, 'success');
      setEduEmail('');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Verification failed.', 'error');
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
      onToast(err instanceof ApiError ? err.message : 'ID submission failed.', 'error');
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
      onToast(err instanceof ApiError ? err.message : 'Unable to send verification code.', 'error');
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
      onToast('Account OTP verified!', 'success');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Invalid verification code.', 'error');
    }
  };

  const handleUnblock = async (targetUserId: string) => {
    await apiFetch('/api/blocks', { method: 'POST', body: JSON.stringify({ targetUserId }) });
    onToast('User unblocked.', 'success');
    await loadDashboard();
  };

  const handleDeleteAccount = async () => {
    try {
      const res = await apiFetch<{ message: string }>('/api/profile', { method: 'DELETE' });
      onToast(res.message, 'success');
      await onRefreshUser();
      onNavigate('home');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Unable to delete account.', 'error');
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
            <h1 className="font-display text-2xl font-bold text-[#1A2B3C]">{user.name}</h1>
            {user.verified_teacher ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF3E6] border border-[#E4D1AE] px-2.5 py-0.5 text-xs font-semibold text-[#8F601A]">
                <IconSchool className="h-3.5 w-3.5" stroke={1.75} />
                Verified Teacher
              </span>
            ) : user.verified_student ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#E4EDF5] border border-[#BFD2E4] px-2.5 py-0.5 text-xs font-semibold text-[#2B5B84]">
                <IconShieldCheck className="h-3.5 w-3.5" stroke={1.75} />
                Verified Student
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-[#4B6075]">
            {user.email || user.phone} · {user.city}, {user.area}
            {user.institution ? ` · ${user.institution}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="rounded-xl bg-[#2B5B84] px-4 py-2 text-xs font-semibold text-white hover:bg-[#204668] min-h-[40px]"
            >
              Admin Console
            </button>
          )}
          <button
            type="button"
            onClick={onNavigate.bind(null, 'messages')}
            className="rounded-xl border border-[#CBD6E2] bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5] min-h-[40px]"
          >
            Messages
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5C1C3] bg-[#FAEDED] px-4 py-2 text-xs font-semibold text-[#9B3439] hover:bg-[#F3D8DA] min-h-[40px]"
          >
            <IconLogout className="h-3.5 w-3.5" stroke={1.75} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Dashboard Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'listings', label: `My Listings (${myListings.length})` },
            { id: 'saved', label: `Saved Books (${savedBooks.length})` },
            { id: 'reservations', label: `Reservations (${reservations.length})` },
            { id: 'groups', label: `My Campus Groups (${myGroups.length})` },
            { id: 'requests', label: `My Requests (${myRequests.length})` },
            { id: 'profile', label: 'Profile & Verification' },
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

      {loading && <p className="text-xs text-[#4B6075]">Refreshing dashboard...</p>}

      {tab === 'listings' && (
        <div className="space-y-4">
          {myListings.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center">
              <p className="text-sm text-[#4B6075]">You have not posted any books yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('sell')}
                className="mt-4 rounded-xl bg-[#2B5B84] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#204668]"
              >
                Sell or Donate a Book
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
                      className="font-display text-base font-semibold text-[#1A2B3C] hover:text-[#2B5B84] text-left"
                    >
                      {item.title}
                    </button>
                    <p className="font-mono text-xs text-[#4B6075] mt-0.5">
                      {formatPricePkr(item.pricePkr, item.listingType)} · Status:{' '}
                      <strong className="text-[#8F601A] uppercase">{item.status}</strong> · {item.city}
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
                      Mark Sold
                    </button>
                  )}
                  {item.status !== 'given' && item.listingType === 'Free/Donate' && (
                    <button
                      type="button"
                      onClick={() => updateListingStatus(item.id, 'given')}
                      className="rounded-lg bg-[#E6F2EC] border border-[#B5D3C4] px-3 py-1.5 text-xs font-medium text-[#255B41]"
                    >
                      Mark Given
                    </button>
                  )}
                  {item.status !== 'exchanged' && item.listingType === 'Exchange' && (
                    <button
                      type="button"
                      onClick={() => updateListingStatus(item.id, 'exchanged')}
                      className="rounded-lg bg-[#E4EDF5] border border-[#BFD2E4] px-3 py-1.5 text-xs font-medium text-[#2B5B84]"
                    >
                      Mark Exchanged
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateListingStatus(item.id, item.status === 'paused' ? 'active' : 'paused')}
                    className="rounded-lg bg-[#F4F6F8] border border-[#D9E2EC] px-3 py-1.5 text-xs font-medium text-[#4B6075] hover:text-[#1A2B3C]"
                  >
                    {item.status === 'paused' ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateListingStatus(item.id, 'deleted')}
                    className="rounded-lg bg-[#FAEDED] border border-[#E5C1C3] px-3 py-1.5 text-xs font-medium text-[#9B3439]"
                  >
                    Delete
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
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#4B6075]">
              No saved books yet. Tap the bookmark icon on any listing to save it here.
            </div>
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
                />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'reservations' && (
        <div className="space-y-4">
          {reservations.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#4B6075]">
              No free book reservations yet.
            </div>
          ) : (
            reservations.map((r) => {
              const amSeller = r.seller_id === user.id;
              return (
                <div
                  key={r.id}
                  className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1A2B3C]">{r.listing_title}</p>
                    <p className="text-xs text-[#4B6075] mt-1">
                      {amSeller ? `Requested by ${r.buyer_name}` : `Donor: ${r.seller_name}`} · Meetup: {r.meetup_spot}
                    </p>
                    <p className="font-mono text-xs text-[#8F601A] mt-1 uppercase font-semibold">Status: {r.status}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {amSeller && r.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleReservationAction(r.id, 'approve')}
                          className="rounded-lg bg-[#2E6B4E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#255940]"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReservationAction(r.id, 'decline')}
                          className="rounded-lg bg-[#FAEDED] border border-[#E5C1C3] px-3 py-1.5 text-xs text-[#9B3439]"
                        >
                          Decline
                        </button>
                      </>
                    )}
                    {amSeller && (r.status === 'pending' || r.status === 'approved') && (
                      <button
                        type="button"
                        onClick={() => handleReservationAction(r.id, 'given')}
                        className="rounded-lg bg-[#2B5B84] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#204668]"
                      >
                        Mark Given
                      </button>
                    )}
                    {!amSeller && (r.status === 'pending' || r.status === 'approved') && (
                      <button
                        type="button"
                        onClick={() => handleReservationAction(r.id, 'cancel')}
                        className="rounded-lg bg-[#F4F6F8] border border-[#D9E2EC] px-3 py-1.5 text-xs text-[#4B6075]"
                      >
                        Cancel Reservation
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
              You have not joined any Campus Groups yet.
            </div>
          ) : (
            myGroups.map((g) => (
              <div key={g.id} className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-display text-base font-semibold text-[#1A2B3C]">{g.name}</p>
                  <p className="text-xs text-[#4B6075] mt-0.5">
                    {g.institution_name} · {g.member_role} ({g.member_status})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenGroup(g.id)}
                  className="rounded-xl bg-[#F4F6F8] border border-[#CBD6E2] px-3.5 py-2 text-xs font-semibold text-[#1A2B3C] hover:bg-[#E4EDF5]"
                >
                  Open
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'requests' && (
        <div className="space-y-3">
          {myRequests.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#4B6075]">
              You have not posted any book requests yet.
            </div>
          ) : (
            myRequests.map((r) => (
              <div key={r.id} className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#1A2B3C]">{r.book_name}</p>
                  <p className="text-xs text-[#4B6075]">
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
            <h2 className="font-display text-lg font-bold text-[#1A2B3C]">Profile Settings</h2>
            <div>
              <label className="block text-xs text-[#4B6075] mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#4B6075] mb-1">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2.5 text-sm min-h-[42px]"
                >
                  {allCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#4B6075] mb-1">Area / Colony</label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-xl bg-[#2B5B84] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#204668]"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>

            {/* OTP Verification Status */}
            <div className="border-t border-[#D9E2EC] pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1A2B3C]">Contact OTP Status</span>
                {user.otp_verified ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#255B41]">
                    <IconCircleCheck className="h-3.5 w-3.5" stroke={1.85} />
                    Verified
                  </span>
                ) : (
                  <span className="text-xs font-medium text-[#8F601A]">Pending OTP verification</span>
                )}
              </div>
              {!user.otp_verified && (
                <div className="space-y-2.5">
                  <p className="text-xs text-[#4B6075]">Enter the 6-digit code sent to your phone/email.</p>
                  <form onSubmit={handleVerifyOtp} className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit code"
                      className="glass-input flex-1 rounded-xl px-3 py-2 text-sm font-mono min-h-[40px]"
                    />
                    <button type="submit" className="rounded-xl bg-[#2B5B84] px-4 py-2 text-xs font-semibold text-white hover:bg-[#204668]">
                      Verify
                    </button>
                  </form>
                  <button
                    type="button"
                    disabled={otpCooldown > 0}
                    onClick={handleRequestOtp}
                    className="text-xs font-medium text-[#2B5B84] hover:underline disabled:text-[#6B7E91]"
                  >
                    {otpCooldown > 0 ? `Resend code in ${otpCooldown}s` : 'Send verification code'}
                  </button>
                </div>
              )}
            </div>
          </form>

          {/* Campus / Teacher Verification + Privacy & Deletion */}
          <div className="glass-panel rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#1A2B3C]">Campus & Teacher Verification</h2>
            <div className="flex gap-2">
              {(['student', 'teacher'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleRequested(r)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize ${
                    roleRequested === r
                      ? 'bg-[#2B5B84] text-white'
                      : 'bg-[#F4F6F8] border border-[#D9E2EC] text-[#4B6075]'
                  }`}
                >
                  Verify as {r}
                </button>
              ))}
            </div>

            <form onSubmit={handleEduVerify} className="space-y-2.5">
              <label className="block text-xs text-[#4B6075]">
                Option 1: Official Institution Email (@gcuf.edu.pk, @uet.edu.pk, @nust.edu.pk, etc.)
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={eduEmail}
                  onChange={(e) => setEduEmail(e.target.value)}
                  placeholder="you@gcuf.edu.pk"
                  className="glass-input flex-1 rounded-xl px-3.5 py-2 text-sm min-h-[40px]"
                />
                <button
                  type="submit"
                  disabled={verifying}
                  className="rounded-xl bg-[#2B5B84] px-4 py-2 text-xs font-semibold text-white hover:bg-[#204668]"
                >
                  Verify
                </button>
              </div>
            </form>

            <div className="space-y-2.5 border-t border-[#D9E2EC] pt-4">
              <label className="block text-xs text-[#4B6075]">
                Option 2: Encrypted Student/Teacher ID Upload (Private admin review; deleted after decision)
              </label>
              <input
                type="text"
                value={instName}
                onChange={(e) => setInstName(e.target.value)}
                placeholder="Your school, college, or university name"
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm min-h-[40px]"
              />
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#CBD6E2] bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5] min-h-[42px]">
                <IconUpload className="h-4 w-4 text-[#2B5B84]" stroke={1.75} />
                <span>Upload ID Photo (JPG/PNG/WebP)</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleIdUpload}
                  className="sr-only"
                />
              </label>
              {myVerifications.map((v) => (
                <p key={v.id} className="text-xs text-[#4B6075]">
                  {v.institution_name} ({v.role_requested}) — <strong className="text-[#8F601A]">{v.status}</strong>
                </p>
              ))}
            </div>

            {blockedUsers.length > 0 && (
              <div className="border-t border-[#D9E2EC] pt-4 space-y-2">
                <h3 className="text-xs font-semibold text-[#1A2B3C]">Blocked Accounts</h3>
                {blockedUsers.map((b) => (
                  <div key={b.blocked_id} className="flex items-center justify-between text-xs text-[#4B6075]">
                    <span>{b.name}</span>
                    <button type="button" onClick={() => handleUnblock(b.blocked_id)} className="text-[#2B5B84] font-medium hover:underline">
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-[#D9E2EC] pt-4 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={onOpenPrivacy} className="text-xs font-medium text-[#2B5B84] underline">
                Privacy Policy & Retention Rules
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5C1C3] bg-[#FAEDED] px-3.5 py-2 text-xs font-semibold text-[#9B3439] hover:bg-[#F3D8DA]"
              >
                <IconTrash className="h-3.5 w-3.5" stroke={1.75} />
                <span>Delete My Account & Data</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.section>
  );
}
