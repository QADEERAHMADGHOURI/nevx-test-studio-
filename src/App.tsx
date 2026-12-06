import { useCallback, useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AdminView } from './components/AdminView';
import { AuthModal } from './components/AuthModal';
import { BookDetailView } from './components/BookDetailView';
import { BookRequestsView } from './components/BookRequestsView';
import { BrowseView } from './components/BrowseView';
import { CampusGroupsView } from './components/CampusGroupsView';
import { DashboardView } from './components/DashboardView';
import { HomeView } from './components/HomeView';
import { MessagesView } from './components/MessagesView';
import { Navbar } from './components/Navbar';
import { PrivacySafetyModal } from './components/PrivacySafetyModal';
import { SellBookView } from './components/SellBookView';
import { apiFetch, ApiError, setMemoryCsrfToken } from './lib/api';
import { auth, syncSavedBookmarkToFirestore } from './lib/firebase';
import { TRANSLATIONS, type LanguageCode } from './lib/pakistanData';
import type { BookListing, BookRequest, CampusGroup, PageView, UserProfile } from './types/marketplace';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

export default function App() {
  const [page, setPage] = useState<PageView>('home');
  const [lang, setLang] = useState<LanguageCode>('en');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [adminClaimAvailable, setAdminClaimAvailable] = useState(false);

  const [listings, setListings] = useState<BookListing[]>([]);
  const [groups, setGroups] = useState<CampusGroup[]>([]);
  const [requests, setRequests] = useState<BookRequest[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [publicError, setPublicError] = useState<string | null>(null);

  const [selectedListingId, setSelectedListingId] = useState<string>('');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [browseInitQuery, setBrowseInitQuery] = useState('');
  const [browseInitCategory, setBrowseInitCategory] = useState('');
  const [browseInitCity, setBrowseInitCity] = useState('');
  const [chatPartner, setChatPartner] = useState<{
    id: string;
    name: string;
    listingId?: string;
    requestId?: string;
  } | null>(null);

  const [authOpen, setAuthOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4500);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const me = await apiFetch<{
        user: UserProfile | null;
        csrfToken: string | null;
        adminClaimAvailable: boolean;
      }>('/api/auth/me');
      setUser(me.user);
      setMemoryCsrfToken(me.csrfToken);
      setAdminClaimAvailable(Boolean(me.adminClaimAvailable));
    } catch {
      setUser(null);
    }
  }, []);

  const refreshPublicData = useCallback(async () => {
    setLoadingPublic(true);
    setPublicError(null);
    try {
      const [lstRes, grpRes, reqRes] = await Promise.all([
        apiFetch<{ listings: BookListing[] }>('/api/listings?limit=60'),
        apiFetch<{ groups: CampusGroup[] }>('/api/groups'),
        apiFetch<{ requests: BookRequest[] }>('/api/requests'),
      ]);
      setListings(lstRes.listings || []);
      setGroups(grpRes.groups || []);
      setRequests(reqRes.requests || []);
    } catch (err) {
      setPublicError(err instanceof ApiError ? err.message : 'Unable to load marketplace data.');
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await refreshAuth();
      await refreshPublicData();
    })();
  }, [refreshAuth, refreshPublicData]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);

  const navigate = (nextPage: PageView) => {
    if (nextPage !== 'buy') {
      setBrowseInitQuery('');
      setBrowseInitCategory('');
      setBrowseInitCity('');
    }
    if (nextPage !== 'groups') {
      setSelectedGroupId(null);
    }
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenListing = (id: string) => {
    setSelectedListingId(id);
    setPage('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSave = async (id: string) => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    try {
      const target = listings.find((item) => item.id === id);
      const res = await apiFetch<{ saved: boolean }>(`/api/listings/${id}/save`, { method: 'POST' });
      setListings((prev) => prev.map((item) => (item.id === id ? { ...item, isSaved: res.saved } : item)));
      void syncSavedBookmarkToFirestore({
        listingId: id,
        title: target?.title ?? 'Book Listing',
        pricePkr: target?.pricePkr ?? 0,
        city: target?.city ?? 'Faisalabad',
        saved: res.saved,
      });
      showToast(res.saved ? 'Saved to your Saved Books list.' : 'Removed from Saved Books.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update saved book.', 'error');
    }
  };

  const handleLogout = async () => {
    try {
      await Promise.all([
        apiFetch('/api/auth/logout', { method: 'POST' }),
        signOut(auth).catch(() => undefined),
      ]);
      setUser(null);
      await refreshAuth();
      await refreshPublicData();
      navigate('home');
      showToast('Signed out safely.', 'success');
    } catch {
      showToast('Could not complete sign out.', 'error');
    }
  };

  const t = TRANSLATIONS[lang];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col">
        <Navbar
          currentPage={page}
          onNavigate={navigate}
          user={user}
          lang={lang}
          onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ur' : 'en'))}
          onOpenAuth={() => setAuthOpen(true)}
          adminClaimAvailable={adminClaimAvailable}
        />

        <main className="flex-1">
          {page === 'home' && (
            <HomeView
              lang={lang}
              listings={listings}
              groups={groups}
              requests={requests}
              loading={loadingPublic}
              onSearch={(q) => {
                setBrowseInitQuery(q);
                setBrowseInitCategory('');
                setBrowseInitCity('');
                setPage('buy');
              }}
              onSelectCategory={(cat) => {
                setBrowseInitCategory(cat);
                setBrowseInitQuery('');
                setBrowseInitCity('');
                setPage('buy');
              }}
              onSelectCity={(city) => {
                setBrowseInitCity(city);
                setBrowseInitQuery('');
                setBrowseInitCategory('');
                setPage('buy');
              }}
              onNavigate={navigate}
              onOpenListing={handleOpenListing}
              onOpenGroup={(id) => {
                setSelectedGroupId(id);
                setPage('groups');
              }}
              onToggleSave={handleToggleSave}
            />
          )}

          {(page === 'buy' || page === 'free') && (
            <BrowseView
              key={`${page}-${browseInitQuery}-${browseInitCategory}-${browseInitCity}`}
              mode={page === 'free' ? 'free' : 'buy'}
              lang={lang}
              listings={listings}
              groups={groups}
              loading={loadingPublic}
              error={publicError}
              initialQuery={browseInitQuery}
              initialCategory={browseInitCategory}
              initialCity={browseInitCity}
              onOpenListing={handleOpenListing}
              onToggleSave={handleToggleSave}
              onRetry={refreshPublicData}
              onSellClick={() => navigate('sell')}
            />
          )}

          {page === 'sell' && (
            <SellBookView
              user={user}
              groups={groups}
              onOpenAuth={() => setAuthOpen(true)}
              onCreated={async (id) => {
                await refreshPublicData();
                handleOpenListing(id);
              }}
              onToast={showToast}
            />
          )}

          {page === 'detail' && selectedListingId && (
            <BookDetailView
              listingId={selectedListingId}
              lang={lang}
              user={user}
              onBack={() => navigate('buy')}
              onOpenListing={handleOpenListing}
              onOpenAuth={() => setAuthOpen(true)}
              onStartChat={(sellerId, sellerName, listingId) => {
                setChatPartner({ id: sellerId, name: sellerName, listingId });
                setPage('messages');
              }}
              onToggleSave={handleToggleSave}
              onToast={showToast}
            />
          )}

          {page === 'groups' && (
            <CampusGroupsView
              user={user}
              groups={groups}
              selectedGroupId={selectedGroupId}
              onSelectGroup={setSelectedGroupId}
              onRefreshGroups={refreshPublicData}
              onOpenListing={handleOpenListing}
              onToggleSave={handleToggleSave}
              onNavigateSell={() => navigate('sell')}
              onOpenAuth={() => setAuthOpen(true)}
              onToast={showToast}
            />
          )}

          {page === 'requests' && (
            <BookRequestsView
              user={user}
              requests={requests}
              groups={groups}
              onRefresh={refreshPublicData}
              onOpenAuth={() => setAuthOpen(true)}
              onStartChat={(userId, userName, requestId) => {
                setChatPartner({ id: userId, name: userName, requestId });
                setPage('messages');
              }}
              onToast={showToast}
            />
          )}

          {page === 'messages' && (
            <MessagesView
              user={user}
              lang={lang}
              initialPartner={chatPartner}
              onOpenAuth={() => setAuthOpen(true)}
              onToast={showToast}
            />
          )}

          {(page === 'dashboard' || page === 'saved') && (
            <DashboardView
              user={user}
              initialTab={page === 'saved' ? 'saved' : 'listings'}
              onOpenAuth={() => setAuthOpen(true)}
              onRefreshUser={refreshAuth}
              onOpenListing={handleOpenListing}
              onToggleSave={handleToggleSave}
              onNavigate={navigate}
              onOpenGroup={(id) => {
                setSelectedGroupId(id);
                setPage('groups');
              }}
              onOpenPrivacy={() => setPrivacyOpen(true)}
              onLogout={handleLogout}
              onToast={showToast}
            />
          )}

          {page === 'admin' && (
            <AdminView user={user} onToast={showToast} onRefreshPublic={refreshPublicData} />
          )}
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="border-t border-[#D9E2EC] bg-[#EEF2F6] pb-20 lg:pb-8">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-display text-base font-bold text-[#1A2B3C]">{t.brand}</p>
              <p className="mt-1 text-xs text-[#4B6075]">{t.safetyMessage}</p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#4B6075]">
              <button type="button" onClick={() => navigate('saved')} className="hover:text-[#1A2B3C] transition-colors">
                {t.navSaved}
              </button>
              <button type="button" onClick={() => navigate('dashboard')} className="hover:text-[#1A2B3C] transition-colors">
                {t.navProfile}
              </button>
              <button type="button" onClick={() => setPrivacyOpen(true)} className="hover:text-[#1A2B3C] transition-colors">
                Privacy & Safety
              </button>
              <button
                type="button"
                onClick={() => setLang((prev) => (prev === 'en' ? 'ur' : 'en'))}
                className="hover:text-[#1A2B3C] transition-colors"
              >
                {lang === 'en' ? 'اردو' : 'English'}
              </button>
              {(user?.role === 'admin' || adminClaimAvailable) && (
                <button
                  type="button"
                  onClick={() => (user?.role === 'admin' ? navigate('admin') : setAuthOpen(true))}
                  className="font-medium text-[#2B5B84] hover:text-[#1A2B3C] transition-colors"
                >
                  {user?.role === 'admin' ? 'Admin Console' : 'Admin Setup'}
                </button>
              )}
            </div>
          </div>
        </footer>

        {/* Modals & Toast */}
        <AuthModal
          open={authOpen}
          adminClaimAvailable={adminClaimAvailable}
          onClose={() => setAuthOpen(false)}
          onSuccess={async () => {
            await refreshAuth();
            await refreshPublicData();
          }}
          onToast={showToast}
        />

        <PrivacySafetyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />

        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              role="status"
              aria-live="polite"
              className={`fixed bottom-20 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 max-w-md rounded-2xl border px-4 py-3 text-xs sm:text-sm font-medium shadow-lg ${
                toast.tone === 'error'
                  ? 'border-[#E5C1C3] bg-[#FAEDED] text-[#9B3439]'
                  : 'border-[#B5D3C4] bg-[#E6F2EC] text-[#255B41]'
              }`}
            >
              {toast.message}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
