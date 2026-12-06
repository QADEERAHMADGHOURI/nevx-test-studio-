import { useEffect, useState } from 'react';
import {
  IconBook2,
  IconBookmark,
  IconBuildingCommunity,
  IconCirclePlus,
  IconClipboardList,
  IconHome,
  IconLanguage,
  IconMenu2,
  IconMessageCircle,
  IconShieldCheck,
  IconShoppingBag,
  IconUser,
  IconX,
} from '@tabler/icons-react';
import { AnimatePresence, motion } from 'motion/react';
import type { LanguageCode } from '../lib/pakistanData';
import { TRANSLATIONS } from '../lib/pakistanData';
import type { PageView, UserProfile } from '../types/marketplace';

interface NavbarProps {
  currentPage: PageView;
  onNavigate: (page: PageView) => void;
  user: UserProfile | null;
  lang: LanguageCode;
  onToggleLang: () => void;
  onOpenAuth: () => void;
  adminClaimAvailable: boolean;
}

export function Navbar({
  currentPage,
  onNavigate,
  user,
  lang,
  onToggleLang,
  onOpenAuth,
  adminClaimAvailable,
}: NavbarProps) {
  const t = TRANSLATIONS[lang];
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moreOpen]);

  const navLinks: Array<{ id: PageView; label: string }> = [
    { id: 'buy', label: t.navBuy },
    { id: 'groups', label: t.navGroups },
    { id: 'free', label: t.navFree },
    { id: 'requests', label: t.navRequests },
    { id: 'messages', label: t.navMessages },
  ];

  const handleNav = (page: PageView) => {
    setMoreOpen(false);
    onNavigate(page);
  };

  return (
    <>
      {/* Desktop, Tablet (768px+), & Mobile Top Menu Bar — Floating Liquid Glass */}
      <header className="sticky top-0 z-40 px-2.5 pt-3 pb-1 lg:px-6 pointer-events-none">
        <div className="pointer-events-auto liquid-glass-menubar mx-auto flex max-w-7xl items-center justify-between gap-1 lg:gap-5 rounded-2xl px-2 py-2 sm:px-2.5 lg:px-5 lg:py-2.5">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-1 lg:gap-2.5 text-start font-display text-base md:text-xs lg:text-xl font-bold tracking-tight text-[#1A2B3C] whitespace-nowrap shrink-0 transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B5B84] rounded-xl px-0.5 lg:px-1 py-0.5"
            aria-label={t.homeAria}
          >
            <span className="flex h-7 w-7 md:h-6 md:w-6 lg:h-8 lg:w-8 items-center justify-center rounded-xl bg-[#E4EDF5]/90 border border-white/85 text-[#2B5B84] shadow-xs">
              <IconBook2 className="h-3.5 w-3.5 lg:h-4 lg:w-4" stroke={1.85} aria-hidden="true" />
            </span>
            <span dir="ltr">{t.brand}</span>
          </button>

          {/* Zone 2: Liquid-Glass Menu Channel (Tablet 768px+ and Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-0.5 lg:gap-1 rounded-xl liquid-glass-channel p-0.5 lg:p-1"
          >
            {navLinks.map((link) => {
              const active = currentPage === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleNav(link.id)}
                  className={`relative rounded-lg px-1.5 lg:px-3.5 py-1.5 text-[11px] lg:text-sm whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B5B84] ${
                    active
                      ? 'liquid-glass-active-tab text-[#2B5B84] font-semibold'
                      : 'text-[#4B6075] font-medium hover:text-[#1A2B3C] hover:bg-white/45'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Language, Account Trigger, CTA & Mobile Menu Button */}
          <div className="flex items-center gap-1 lg:gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              aria-label={lang === 'en' ? t.switchToUrdu : t.switchToEnglish}
              className="hidden md:inline-flex items-center gap-1 lg:gap-1.5 rounded-xl liquid-glass-chip px-1.5 lg:px-3 py-1.5 lg:py-2 text-[11px] lg:text-xs font-medium text-[#4B6075] hover:text-[#1A2B3C] hover:bg-white/85 transition-colors whitespace-nowrap shrink-0 min-h-[34px] lg:min-h-[38px]"
            >
              <IconLanguage className="h-3.5 w-3.5 text-[#2B5B84]" stroke={1.75} aria-hidden="true" />
              <span>{lang === 'en' ? 'اردو' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={() => (user ? handleNav('dashboard') : onOpenAuth())}
              className="hidden md:inline-flex items-center gap-1 lg:gap-2 rounded-xl liquid-glass-chip px-1.5 lg:px-3.5 py-1.5 lg:py-2 text-[11px] lg:text-xs font-medium text-[#1A2B3C] hover:bg-white/85 transition-colors whitespace-nowrap shrink-0 min-h-[34px] lg:min-h-[38px]"
            >
              <IconUser className="h-3.5 w-3.5 lg:h-4 lg:w-4 text-[#2B5B84]" stroke={1.75} aria-hidden="true" />
              <span className="max-w-[68px] lg:max-w-[110px] truncate">{user ? user.name.split(' ')[0] : t.signIn}</span>
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => handleNav('sell')}
              className="inline-flex items-center gap-1 lg:gap-1.5 rounded-xl bg-[#2B5B84] px-2 lg:px-4 py-1.5 lg:py-2 text-[11px] sm:text-xs lg:text-sm font-semibold text-white shadow-[0_4px_12px_rgba(43,91,132,0.28),inset_0_1px_0_rgba(255,255,255,0.22)] hover:bg-[#204668] transition whitespace-nowrap shrink-0 min-h-[34px] lg:min-h-[38px]"
            >
              <IconCirclePlus className="h-3.5 w-3.5 lg:h-4 lg:w-4" stroke={2} aria-hidden="true" />
              <span>{t.navSell}</span>
            </motion.button>

            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-label={t.openMenu}
              aria-expanded={moreOpen}
              className="inline-flex md:hidden items-center justify-center rounded-xl liquid-glass-chip h-[38px] w-[38px] text-[#1A2B3C] hover:bg-white/85 transition-colors"
            >
              <IconMenu2 className="h-4 w-4 text-[#2B5B84]" stroke={1.85} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Thumb-Zone Navigation (phones < 768px only) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t border-[#D9E2EC] bg-white/95 backdrop-blur-md md:hidden"
      >
        {[
          { id: 'home' as PageView, label: t.navHome, icon: IconHome },
          { id: 'buy' as PageView, label: lang === 'ur' ? t.navBuy : t.navBuy.split(' ')[0], icon: IconShoppingBag },
          { id: 'sell' as PageView, label: lang === 'ur' ? t.navSell : t.navSell.split(' ')[0], icon: IconCirclePlus },
          { id: 'free' as PageView, label: lang === 'ur' ? t.navFree : t.navFree.split(' ')[0], icon: IconBook2 },
        ].map((item) => {
          const Icon = item.icon;
          const active = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`flex flex-col items-center justify-center py-2 min-h-[52px] text-[11px] font-medium transition-colors ${
                active ? 'text-[#2B5B84] font-semibold' : 'text-[#4B6075]'
              }`}
            >
              <Icon className="h-5 w-5 mb-0.5" stroke={1.75} aria-hidden="true" />
              <span className="truncate max-w-[68px]">{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          className="flex flex-col items-center justify-center py-2 min-h-[52px] text-[11px] font-medium text-[#4B6075]"
        >
          <IconMenu2 className="h-5 w-5 mb-0.5" stroke={1.75} aria-hidden="true" />
          <span>{t.moreLabel}</span>
        </button>
      </nav>

      {/* Mobile More Drawer (phones < 768px) */}
      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div
              key="mobile-more-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMoreOpen(false)}
              className="fixed inset-0 z-50 bg-[#1A2B3C]/45 backdrop-blur-sm md:hidden"
              aria-hidden="true"
            />
            <motion.div
              key="mobile-more-sheet"
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 28 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              role="dialog"
              aria-modal="true"
              aria-label={t.menuTitle}
              className="fixed inset-x-0 bottom-0 z-[60] max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-[#CBD6E2] bg-white p-5 pb-8 shadow-2xl md:hidden"
            >
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[#CBD6E2]" />
              <div className="flex items-center justify-between mb-4">
                <span className="font-display text-lg font-semibold text-[#1A2B3C]">{t.menuTitle}</span>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label={t.closeMenu}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF0F5] text-[#1A2B3C]"
                >
                  <IconX className="h-5 w-5" stroke={1.75} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleNav('groups')}
                  className="flex items-center gap-2 rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] px-3 py-3 text-start text-xs sm:text-sm font-medium text-[#1A2B3C] min-h-[44px]"
                >
                  <IconBuildingCommunity className="h-4 w-4 text-[#2B5B84] shrink-0" stroke={1.75} />
                  <span className="truncate whitespace-nowrap">{t.navGroups}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('requests')}
                  className="flex items-center gap-2 rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] px-3 py-3 text-start text-xs sm:text-sm font-medium text-[#1A2B3C] min-h-[44px]"
                >
                  <IconClipboardList className="h-4 w-4 text-[#8F601A] shrink-0" stroke={1.75} />
                  <span className="truncate whitespace-nowrap">{t.navRequests}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('messages')}
                  className="flex items-center gap-2 rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] px-3 py-3 text-start text-xs sm:text-sm font-medium text-[#1A2B3C] min-h-[44px]"
                >
                  <IconMessageCircle className="h-4 w-4 text-[#2B5B84] shrink-0" stroke={1.75} />
                  <span className="truncate whitespace-nowrap">{t.navMessages}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('saved')}
                  className="flex items-center gap-2 rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] px-3 py-3 text-start text-xs sm:text-sm font-medium text-[#1A2B3C] min-h-[44px]"
                >
                  <IconBookmark className="h-4 w-4 text-[#8F601A] shrink-0" stroke={1.75} />
                  <span className="truncate whitespace-nowrap">{t.navSaved}</span>
                </button>
                <button
                  type="button"
                  onClick={() => (user ? handleNav('dashboard') : (setMoreOpen(false), onOpenAuth()))}
                  className="flex items-center gap-2 rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] px-3 py-3 text-start text-xs sm:text-sm font-medium text-[#1A2B3C] min-h-[44px]"
                >
                  <IconUser className="h-4 w-4 text-[#2B5B84] shrink-0" stroke={1.75} />
                  <span className="truncate whitespace-nowrap">{user ? t.navProfile : t.signIn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleLang();
                    setMoreOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] px-3 py-3 text-start text-xs sm:text-sm font-medium text-[#1A2B3C] min-h-[44px]"
                >
                  <IconLanguage className="h-4 w-4 text-[#2B5B84] shrink-0" stroke={1.75} />
                  <span className="truncate whitespace-nowrap">{lang === 'en' ? t.switchToUrdu : t.switchToEnglish}</span>
                </button>
                {(user?.role === 'admin' || adminClaimAvailable) && (
                  <button
                    type="button"
                    onClick={() => (user?.role === 'admin' ? handleNav('admin') : (setMoreOpen(false), onOpenAuth()))}
                    className="col-span-2 flex items-center gap-2 rounded-xl bg-[#E4EDF5] border border-[#BFD2E4] px-3 py-3 text-start text-xs sm:text-sm font-medium text-[#1A2B3C] min-h-[44px]"
                  >
                    <IconShieldCheck className="h-4 w-4 text-[#2B5B84] shrink-0" stroke={1.75} />
                    <span>{user?.role === 'admin' ? t.adminConsole : t.adminSetup}</span>
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
