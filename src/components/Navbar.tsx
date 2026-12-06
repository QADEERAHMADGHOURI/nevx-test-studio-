import { useState } from 'react';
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
      {/* Desktop & Mobile Top Menu Bar — Floating Liquid Glass */}
      <header className="sticky top-0 z-40 px-3 pt-3 pb-1 sm:px-6 pointer-events-none">
        <div className="pointer-events-auto liquid-glass-menubar mx-auto flex max-w-7xl items-center justify-between gap-3 sm:gap-5 rounded-2xl px-3.5 py-2.5 sm:px-5">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-2.5 text-left font-display text-lg sm:text-xl font-bold tracking-tight text-[#1A2B3C] whitespace-nowrap shrink-0 transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B5B84] rounded-xl px-1 py-0.5"
            aria-label="Nevx Store Home"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E4EDF5]/90 border border-white/85 text-[#2B5B84] shadow-xs">
              <IconBook2 className="h-4 w-4" stroke={1.85} aria-hidden="true" />
            </span>
            <span>{t.brand}</span>
          </button>

          {/* Zone 2: Liquid-Glass Menu Channel */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 rounded-xl liquid-glass-channel p-1"
          >
            {navLinks.map((link) => {
              const active = currentPage === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleNav(link.id)}
                  className={`relative rounded-lg px-3.5 py-1.5 text-sm whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B5B84] ${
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
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              aria-label={lang === 'en' ? 'Switch to Urdu' : 'Switch to English'}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl liquid-glass-chip px-3 py-2 text-xs font-medium text-[#4B6075] hover:text-[#1A2B3C] hover:bg-white/85 transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
            >
              <IconLanguage className="h-3.5 w-3.5 text-[#2B5B84]" stroke={1.75} aria-hidden="true" />
              <span>{lang === 'en' ? 'اردو' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={() => (user ? handleNav('dashboard') : onOpenAuth())}
              className="hidden sm:inline-flex items-center gap-2 rounded-xl liquid-glass-chip px-3.5 py-2 text-xs font-medium text-[#1A2B3C] hover:bg-white/85 transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
            >
              <IconUser className="h-4 w-4 text-[#2B5B84]" stroke={1.75} aria-hidden="true" />
              <span className="max-w-[110px] truncate">{user ? user.name.split(' ')[0] : t.signIn}</span>
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => handleNav('sell')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2B5B84] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-[0_4px_12px_rgba(43,91,132,0.28),inset_0_1px_0_rgba(255,255,255,0.22)] hover:bg-[#204668] transition whitespace-nowrap shrink-0 min-h-[38px]"
            >
              <IconCirclePlus className="h-4 w-4" stroke={2} aria-hidden="true" />
              <span>{t.navSell}</span>
            </motion.button>

            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-label="Open menu"
              aria-expanded={moreOpen}
              className="inline-flex lg:hidden items-center justify-center rounded-xl liquid-glass-chip h-[38px] w-[38px] text-[#1A2B3C] hover:bg-white/85 transition-colors"
            >
              <IconMenu2 className="h-4 w-4 text-[#2B5B84]" stroke={1.85} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t border-[#D9E2EC] bg-white/95 backdrop-blur-md lg:hidden"
      >
        {[
          { id: 'home' as PageView, label: t.navHome, icon: IconHome },
          { id: 'buy' as PageView, label: t.navBuy.split(' ')[0], icon: IconShoppingBag },
          { id: 'sell' as PageView, label: t.navSell.split(' ')[0], icon: IconCirclePlus },
          { id: 'free' as PageView, label: t.navFree.split(' ')[0], icon: IconBook2 },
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
              <span className="truncate max-w-[64px]">{item.label}</span>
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
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      <AnimatePresence>
        {moreOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end bg-[#1A2B3C]/40 backdrop-blur-sm lg:hidden"
            onClick={() => setMoreOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl glass-panel-strong p-5 pb-8"
            >
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[#CBD6E2]" />
              <div className="flex items-center justify-between mb-4">
                <span className="font-display text-lg font-semibold text-[#1A2B3C]">Nevx Store Menu</span>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label="Close navigation menu"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF0F5] text-[#1A2B3C]"
                >
                  <IconX className="h-5 w-5" stroke={1.75} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleNav('groups')}
                  className="flex items-center gap-2.5 rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] px-3.5 py-3 text-sm text-[#1A2B3C] min-h-[44px]"
                >
                  <IconBuildingCommunity className="h-4 w-4 text-[#2B5B84]" stroke={1.75} />
                  <span>{t.navGroups}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('requests')}
                  className="flex items-center gap-2.5 rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] px-3.5 py-3 text-sm text-[#1A2B3C] min-h-[44px]"
                >
                  <IconClipboardList className="h-4 w-4 text-[#8F601A]" stroke={1.75} />
                  <span>{t.navRequests}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('messages')}
                  className="flex items-center gap-2.5 rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] px-3.5 py-3 text-sm text-[#1A2B3C] min-h-[44px]"
                >
                  <IconMessageCircle className="h-4 w-4 text-[#2B5B84]" stroke={1.75} />
                  <span>{t.navMessages}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('saved')}
                  className="flex items-center gap-2.5 rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] px-3.5 py-3 text-sm text-[#1A2B3C] min-h-[44px]"
                >
                  <IconBookmark className="h-4 w-4 text-[#8F601A]" stroke={1.75} />
                  <span>{t.navSaved}</span>
                </button>
                <button
                  type="button"
                  onClick={() => (user ? handleNav('dashboard') : (setMoreOpen(false), onOpenAuth()))}
                  className="flex items-center gap-2.5 rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] px-3.5 py-3 text-sm text-[#1A2B3C] min-h-[44px]"
                >
                  <IconUser className="h-4 w-4 text-[#2B5B84]" stroke={1.75} />
                  <span>{user ? t.navProfile : t.signIn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleLang();
                    setMoreOpen(false);
                  }}
                  className="flex items-center gap-2.5 rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] px-3.5 py-3 text-sm text-[#1A2B3C] min-h-[44px]"
                >
                  <IconLanguage className="h-4 w-4 text-[#2B5B84]" stroke={1.75} />
                  <span>{lang === 'en' ? 'اردو زبان' : 'English'}</span>
                </button>
                {(user?.role === 'admin' || adminClaimAvailable) && (
                  <button
                    type="button"
                    onClick={() => (user?.role === 'admin' ? handleNav('admin') : (setMoreOpen(false), onOpenAuth()))}
                    className="col-span-2 flex items-center gap-2.5 rounded-xl bg-[#E4EDF5] border border-[#BFD2E4] px-3.5 py-3 text-sm text-[#1A2B3C] min-h-[44px]"
                  >
                    <IconShieldCheck className="h-4 w-4 text-[#2B5B84]" stroke={1.75} />
                    <span>{user?.role === 'admin' ? 'Admin Console' : 'Platform Admin Setup'}</span>
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
