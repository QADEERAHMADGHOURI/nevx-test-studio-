import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowRight,
  IconBook2,
  IconBooks,
  IconBuildingCommunity,
  IconClipboardList,
  IconFileText,
  IconFlask,
  IconLock,
  IconMapPin,
  IconNotebook,
  IconRefresh,
  IconSchool,
  IconSearch,
  IconShieldCheck,
  IconStethoscope,
  IconUsers,
} from '@tabler/icons-react';
import { motion } from 'motion/react';
import {
  BOOK_CATEGORIES,
  GENERATED_IMAGES,
  POPULAR_CITIES,
  TRANSLATIONS,
  translateApiError,
  translateCategory,
  translateCity,
  translateCondition,
  type LanguageCode,
} from '../lib/pakistanData';
import type { BookListing, BookRequest, CampusGroup, PageView } from '../types/marketplace';
import { BookCard, BookCardSkeleton } from './BookCard';

interface HomeViewProps {
  lang: LanguageCode;
  listings: BookListing[];
  groups: CampusGroup[];
  requests: BookRequest[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSearch: (query: string) => void;
  onSelectCategory: (category: string) => void;
  onSelectCity: (city: string) => void;
  onNavigate: (page: PageView) => void;
  onPostRequest: () => void;
  onOpenListing: (id: string) => void;
  onOpenGroup: (id: string) => void;
  onToggleSave: (id: string) => void;
}

const CATEGORY_ICONS = [
  IconSchool,
  IconBooks,
  IconBuildingCommunity,
  IconStethoscope,
  IconNotebook,
  IconBook2,
  IconFileText,
];

function ReadingLampScene({
  lit,
  interactive = true,
  lang,
  featuredListing,
  gcufGroup,
  freeListing,
  onOpenListing,
  onOpenGroup,
  onNavigateBuy,
  onNavigateGroups,
  onNavigateFree,
}: {
  lit: boolean;
  interactive?: boolean;
  lang: LanguageCode;
  featuredListing?: BookListing;
  gcufGroup?: CampusGroup;
  freeListing?: BookListing;
  onOpenListing: (id: string) => void;
  onOpenGroup: (id: string) => void;
  onNavigateBuy: () => void;
  onNavigateGroups: () => void;
  onNavigateFree: () => void;
}) {
  const t = TRANSLATIONS[lang];
  const featuredTitle = featuredListing?.title || 'Data Structures & Algorithms in C++';
  const featuredPrice = featuredListing ? `PKR ${featuredListing.pricePkr}` : 'PKR 850';
  const featuredLocation = featuredListing
    ? `${translateCity(featuredListing.city, lang)} · ${featuredListing.area}`
    : `${translateCity('Faisalabad', lang)} · GCUF`;

  const featuredContent = (
    <div className="flex items-center gap-3.5">
      <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-[#D9E2EC] bg-[#EAF0F5]">
        <img
          src={featuredListing?.photos?.[0] || GENERATED_IMAGES.bookAlgorithms}
          alt=""
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover ${lit ? 'brightness-100' : 'brightness-90 opacity-75'}`}
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className={`font-mono text-[11px] truncate ${lit ? 'text-[#2B5B84] font-medium' : 'text-[#5A7188]'}`}>
          {featuredLocation}
        </p>
        <p dir="auto" className="mt-1 font-display text-sm sm:text-base font-bold text-[#1A2B3C] line-clamp-2">
          {featuredTitle}
        </p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span
            dir="ltr"
            className={`font-mono tabular-nums text-sm font-bold ${
              lit ? 'text-[#1A2B3C]' : 'text-[#4B6075]'
            }`}
          >
            {featuredPrice}
          </span>
          <span className={`font-mono text-[11px] ${lit ? 'text-[#2B5B84]' : 'text-[#5A7188]'}`}>
            {translateCondition(featuredListing?.condition || 'Like New', lang)}
          </span>
        </div>
      </div>
    </div>
  );

  const featuredClass = `w-full rounded-2xl border p-4 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B5B84] ${
    lit
      ? 'border-[#B8CCE0] bg-white shadow-[0_10px_28px_rgba(26,43,60,0.09)]'
      : 'border-[#C8D5E2] bg-[#ECF2F8]/90 opacity-75 hover:opacity-100'
  }`;

  const groupContent = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span
          className={`font-mono text-[10px] uppercase tracking-wider font-semibold ${
            lit ? 'text-[#2B5B84]' : 'text-[#5A7188]'
          }`}
        >
          {t.campusGroupTag}
        </span>
        <IconMapPin className={`h-3.5 w-3.5 ${lit ? 'text-[#2B5B84]' : 'text-[#5A7188]'}`} stroke={1.75} />
      </div>
      <p dir="auto" className="mt-0.5 text-xs font-semibold text-[#1A2B3C] truncate">
        {gcufGroup?.name || 'GCUF Book Exchange'}
      </p>
      <p className="font-mono text-[11px] text-[#4B6075] truncate">
        {translateCity(gcufGroup?.city || 'Faisalabad', lang)} · {t.verifiedPeers}
      </p>
    </>
  );

  const groupClass = `rounded-xl border px-3.5 py-2.5 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B5B84] ${
    lit
      ? 'border-[#B8CCE0] bg-[#F3F8FC] shadow-xs'
      : 'border-[#C8D5E2] bg-[#E8EFF6]/85 opacity-75 hover:opacity-100'
  }`;

  const freeContent = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-block rounded-md bg-[#2E6B4E] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
          {t.freeBadge}
        </span>
        <span dir="ltr" className="font-mono text-[11px] text-[#255B41] font-semibold">
          PKR 0
        </span>
      </div>
      <p dir="auto" className="mt-1 text-xs font-semibold text-[#1A2B3C] truncate">
        {freeListing?.title || 'Calculus & Analytical Geometry'}
      </p>
    </>
  );

  const freeClass = `rounded-xl border px-3.5 py-2.5 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B5B84] ${
    lit
      ? 'border-[#B5D3C4] bg-[#E6F2EC] shadow-xs'
      : 'border-[#C8D5E2] bg-[#E8EFF6]/85 opacity-75 hover:opacity-100'
  }`;

  return (
    <div
      className={`relative h-full w-full select-none overflow-hidden rounded-2xl border ${
        lit ? 'border-[#C6D5E4] bg-[#F8FAFC]' : 'border-[#D5E0EB] bg-[#DFE7F0]'
      }`}
    >
      {/* Layer 1: Natural Daylight Atmosphere + Campus Skyline Silhouette */}
      <div
        className={`absolute inset-0 ${
          lit
            ? 'bg-[radial-gradient(circle_at_60%_44%,rgba(255,248,232,0.88),rgba(235,242,249,0.92)_62%,#E3ECF4_100%)]'
            : 'bg-[linear-gradient(180deg,#DCE5EE_0%,#CFDCE8_100%)]'
        }`}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 600 180"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-36 w-full ${
          lit ? 'opacity-25 text-[#2B5B84]' : 'opacity-15 text-[#587490]'
        }`}
        preserveAspectRatio="none"
      >
        <path
          fill="currentColor"
          d="M0 180 L0 132 L44 132 L44 108 L82 108 L82 136 L128 136 L128 96 L154 78 L180 96 L180 136 L236 136 L236 112 L274 112 L274 62 L286 38 L298 62 L298 112 L346 112 L346 128 L410 128 L410 98 L452 98 L452 138 L508 138 L508 106 L552 106 L552 134 L600 134 L600 180 Z"
        />
      </svg>

      {/* Layer 2: Horizontal-parallax Bookshelf Row */}
      <div className="reading-lamp-parallax relative z-10 flex h-full flex-col justify-between p-5 sm:p-7">
        {/* Top Shelf Strip */}
        <div className="grid grid-cols-4 gap-3">
          {[
            {
              img: GENERATED_IMAGES.bookAlgorithms,
              spine: 'BSCS · Ch 4',
              tag: translateCategory('University Books', lang),
            },
            {
              img: GENERATED_IMAGES.bookPhysics,
              spine: 'FSc Part II',
              tag: translateCategory('College Books', lang),
            },
            {
              img: GENERATED_IMAGES.bookMdcat,
              spine: 'MDCAT Prep',
              tag: translateCategory('Entry Test Books', lang),
            },
            {
              img: GENERATED_IMAGES.bookLiterature,
              spine: 'Urdu Adab',
              tag: translateCategory('Novels', lang),
            },
          ].map((shelfBook) => (
            <div
              key={shelfBook.spine}
              className={`overflow-hidden rounded-xl border transition-opacity ${
                lit
                  ? 'border-[#C6D5E4] bg-white shadow-sm opacity-100'
                  : 'border-[#C8D5E2] bg-[#E8EFF6]/85 opacity-60 saturate-50'
              }`}
            >
              <div className="relative h-20 sm:h-24 w-full overflow-hidden">
                <img
                  src={shelfBook.img}
                  alt=""
                  referrerPolicy="no-referrer"
                  className={`h-full w-full object-cover ${lit ? 'brightness-100 saturate-100' : 'brightness-90 opacity-75'}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1A2B3C]/25 via-transparent to-transparent" />
              </div>
              <div className="px-2 py-1.5">
                <p
                  dir="ltr"
                  className={`font-mono text-[10px] truncate ${lit ? 'text-[#2B5B84] font-semibold' : 'text-[#5A7188]'}`}
                >
                  {shelfBook.spine}
                </p>
                <p className={`text-[11px] font-medium truncate ${lit ? 'text-[#1A2B3C]' : 'text-[#4B6075]'}`}>
                  {shelfBook.tag}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Layer 3 & 4: Illuminated Featured Stack + Partially Revealed Marketplace Slips */}
        <div className="my-auto grid grid-cols-1 gap-4 py-4 sm:grid-cols-12 sm:items-end">
          {/* Featured Book Card */}
          <div className="sm:col-span-7">
            {interactive ? (
              <button
                type="button"
                onClick={() => (featuredListing ? onOpenListing(featuredListing.id) : onNavigateBuy())}
                className={`${featuredClass} cursor-pointer`}
              >
                {featuredContent}
              </button>
            ) : (
              <div className={featuredClass}>{featuredContent}</div>
            )}
          </div>

          {/* Marketplace Slips (Campus Pin + Free Donation Slip) */}
          <div className="sm:col-span-5 flex flex-col gap-3">
            {interactive ? (
              <button
                type="button"
                onClick={() => (gcufGroup ? onOpenGroup(gcufGroup.id) : onNavigateGroups())}
                className={`${groupClass} cursor-pointer`}
              >
                {groupContent}
              </button>
            ) : (
              <div className={groupClass}>{groupContent}</div>
            )}

            {interactive ? (
              <button
                type="button"
                onClick={freeListing ? () => onOpenListing(freeListing.id) : onNavigateFree}
                className={`${freeClass} cursor-pointer`}
              >
                {freeContent}
              </button>
            ) : (
              <div className={freeClass}>{freeContent}</div>
            )}
          </div>
        </div>

        {/* Desk Baseline Annotation */}
        <div className="flex items-center justify-between gap-2 border-t border-[#C8D5E2] pt-3 font-mono text-[11px] text-[#4B6075]">
          <span className="truncate">{t.directHandoverNote}</span>
          <span className={`hidden md:inline shrink-0 ${lit ? 'text-[#2B5B84] font-medium' : 'text-[#5A7188]'}`}>
            {t.movePointerToReveal}
          </span>
        </div>
      </div>
    </div>
  );
}

function SectionErrorCard({
  message,
  retryLabel,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <div className="glass-panel rounded-2xl p-6 text-center space-y-3">
      <div className="flex items-center justify-center gap-2 text-sm text-[#9B3439]">
        <IconAlertCircle className="h-4 w-4 shrink-0" stroke={1.85} aria-hidden="true" />
        <span>{message}</span>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2B5B84] px-4 py-2 text-xs font-semibold text-white hover:bg-[#204668] transition"
      >
        <IconRefresh className="h-3.5 w-3.5" stroke={1.85} aria-hidden="true" />
        <span>{retryLabel}</span>
      </button>
    </div>
  );
}

export function HomeView({
  lang,
  listings,
  groups,
  requests,
  loading,
  error,
  onRetry,
  onSearch,
  onSelectCategory,
  onSelectCity,
  onNavigate,
  onPostRequest,
  onOpenListing,
  onOpenGroup,
  onToggleSave,
}: HomeViewProps) {
  const t = TRANSLATIONS[lang];
  const [heroQuery, setHeroQuery] = useState('');
  const stageRef = useRef<HTMLDivElement | null>(null);
  const targetLamp = useRef({ x: 60, y: 52, shiftX: 0 });
  const currentLamp = useRef({ x: 60, y: 52, shiftX: 0 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    const tick = () => {
      const curr = currentLamp.current;
      const tgt = targetLamp.current;
      curr.x += (tgt.x - curr.x) * 0.14;
      curr.y += (tgt.y - curr.y) * 0.14;
      curr.shiftX += (tgt.shiftX - curr.shiftX) * 0.12;

      el.style.setProperty('--lamp-x', `${curr.x.toFixed(2)}%`);
      el.style.setProperty('--lamp-y', `${curr.y.toFixed(2)}%`);
      el.style.setProperty('--lamp-shift-x', `${curr.shiftX.toFixed(2)}px`);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const updateLampTarget = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xPct = Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(10, Math.min(90, ((clientY - rect.top) / rect.height) * 100));
    const normalizedX = (xPct - 50) / 50;
    targetLamp.current = {
      x: xPct,
      y: yPct,
      shiftX: -normalizedX * 10,
    };
  };

  const handleStagePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    updateLampTarget(e.clientX, e.clientY);
  };

  const handleStageLeave = () => {
    targetLamp.current = { x: 60, y: 52, shiftX: 0 };
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(heroQuery);
  };

  const latestListings = listings.slice(0, 6);
  const freeListings = listings.filter((l) => l.listingType === 'Free/Donate' || l.pricePkr === 0).slice(0, 3);
  const featuredGroups = groups.filter((g) => g.approvalStatus === 'approved').slice(0, 4);
  const activeRequests = requests.filter((r) => r.status === 'Open').slice(0, 3);

  const featuredHeroListing = listings.find((l) => l.pricePkr > 0) || listings[0];
  const gcufHeroGroup =
    featuredGroups.find((g) => g.name.toLowerCase().includes('gcuf')) || featuredGroups[0];
  const freeHeroListing = freeListings[0];
  const localizedError = translateApiError(error, lang);

  return (
    <div className="space-y-16 pb-20">
      {/* Full-Viewport Calm Library Hero */}
      <section className="relative mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:pt-8">
        <div className="glass-panel rounded-3xl p-6 sm:p-8 lg:p-10 min-h-[calc(100dvh-116px)] flex flex-col justify-between">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch flex-1">
            {/* Left Copy & Search */}
            <div className="flex flex-col justify-between lg:col-span-5 pt-1">
              <div>
                <p className="text-xs font-mono font-medium uppercase tracking-[0.14em] text-[#2B5B84]">
                  {t.tagline}
                </p>

                <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.06] tracking-[-0.025em] text-[#1A2B3C] sm:text-5xl">
                  {t.heroHeadline}
                </h1>

                <p className="mt-4 max-w-md text-base leading-relaxed text-[#4B6075]">{t.heroSubhead}</p>

                {/* Primary Search Bar + Nearby Quick Buttons */}
                <form onSubmit={handleSubmit} className="mt-7 space-y-3">
                  <label htmlFor="hero-search-input" className="sr-only">
                    {t.searchPlaceholder}
                  </label>
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <div className="relative flex-1">
                      <IconSearch
                        className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7E91]"
                        stroke={1.75}
                        aria-hidden="true"
                      />
                      <input
                        id="hero-search-input"
                        type="search"
                        value={heroQuery}
                        onChange={(e) => setHeroQuery(e.target.value)}
                        placeholder={t.searchPlaceholder}
                        className="glass-input w-full rounded-xl py-3 ps-10 pe-4 text-sm min-h-[46px]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded-xl bg-[#2B5B84] px-5 py-3 text-sm font-semibold text-white hover:bg-[#204668] transition min-h-[46px] whitespace-nowrap shrink-0"
                    >
                      {t.searchButton}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B6075]">
                    <span>{t.nearbyLabel}</span>
                    {(['Faisalabad', 'Lahore', 'Islamabad'] as const).map((cityName) => (
                      <button
                        key={cityName}
                        type="button"
                        onClick={() => onSelectCity(cityName)}
                        className="rounded-lg border border-[#D9E2EC] bg-[#F4F6F8] px-2.5 py-1 font-mono text-[11px] text-[#1A2B3C] hover:border-[#2B5B84] hover:text-[#2B5B84] transition-colors"
                      >
                        {translateCity(cityName, lang)}
                      </button>
                    ))}
                  </div>
                </form>

                {/* Hero CTAs */}
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('buy')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#2B5B84] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#204668] transition min-h-[46px]"
                  >
                    <IconBook2 className="h-4 w-4" stroke={1.9} aria-hidden="true" />
                    <span>{t.browseBooks}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('sell')}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#CBD6E2] bg-white px-5 py-3 text-sm font-semibold text-[#1A2B3C] hover:bg-[#F4F6F8] transition min-h-[46px]"
                  >
                    <span>{t.sellABook}</span>
                    <IconArrowRight
                      className={`h-4 w-4 ${lang === 'ur' ? 'rotate-180' : ''}`}
                      stroke={1.75}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              {/* Trust Microcopy */}
              <div className="mt-8 flex items-center gap-2.5 border-t border-[#E6ECF2] pt-4 text-xs text-[#4B6075]">
                <IconShieldCheck className="h-4 w-4 text-[#2E6B4E] shrink-0" stroke={1.9} aria-hidden="true" />
                <span>{t.trustLine}</span>
              </div>
            </div>

            {/* Right Interactive Study Desk Showcase */}
            <div
              ref={stageRef}
              onPointerMove={handleStagePointerMove}
              onPointerLeave={handleStageLeave}
              className="reading-lamp-stage relative min-h-[360px] lg:min-h-[470px] lg:col-span-7 overflow-hidden rounded-2xl touch-pan-y"
              aria-label={t.deskAriaLabel}
            >
              {/* Single Interactive Accessible Layer */}
              <ReadingLampScene
                lit={false}
                interactive
                lang={lang}
                featuredListing={featuredHeroListing}
                gcufGroup={gcufHeroGroup}
                freeListing={freeHeroListing}
                onOpenListing={onOpenListing}
                onOpenGroup={onOpenGroup}
                onNavigateBuy={() => onNavigate('buy')}
                onNavigateGroups={() => onNavigate('groups')}
                onNavigateFree={() => onNavigate('free')}
              />

              {/* Visual-Only Spotlight Layer (non-interactive, hidden from accessibility tree) */}
              <div aria-hidden="true" className="reading-lamp-lit pointer-events-none absolute inset-0">
                <ReadingLampScene
                  lit
                  interactive={false}
                  lang={lang}
                  featuredListing={featuredHeroListing}
                  gcufGroup={gcufHeroGroup}
                  freeListing={freeHeroListing}
                  onOpenListing={onOpenListing}
                  onOpenGroup={onOpenGroup}
                  onNavigateBuy={() => onNavigate('buy')}
                  onNavigateGroups={() => onNavigate('groups')}
                  onNavigateFree={() => onNavigate('free')}
                />
              </div>

              {/* Soft Natural Window Light Cone */}
              <div aria-hidden="true" className="reading-lamp-glow pointer-events-none absolute inset-0" />

              {/* Subtle fine-pointer focus ring */}
              <div
                aria-hidden="true"
                className="reading-lamp-cursor pointer-events-none absolute h-8 w-8 rounded-full border border-[#2B5B84]/35 bg-[#FAF3E6]/25"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Browse Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-6">
          <h2 className="font-display text-2xl font-bold text-[#1A2B3C]">{t.categoriesTitle}</h2>
          <button
            type="button"
            onClick={() => onNavigate('buy')}
            className="text-sm font-semibold text-[#2B5B84] hover:text-[#1A2B3C] transition-colors whitespace-nowrap"
          >
            {t.viewAllBooks}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {BOOK_CATEGORIES.map((category, idx) => {
            const CatIcon = CATEGORY_ICONS[idx % CATEGORY_ICONS.length]!;
            return (
              <motion.button
                key={category}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectCategory(category)}
                className="glass-panel rounded-2xl p-4 text-start transition-colors hover:border-[#9EB7CE] min-h-[92px] flex flex-col justify-between"
              >
                <CatIcon className="h-5 w-5 text-[#2B5B84]" stroke={1.75} aria-hidden="true" />
                <span className="mt-3 text-sm font-semibold text-[#1A2B3C] leading-snug">
                  {translateCategory(category, lang)}
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Latest Listings */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-6">
          <h2 className="font-display text-2xl font-bold text-[#1A2B3C]">{t.latestListingsTitle}</h2>
          <button
            type="button"
            onClick={() => onNavigate('buy')}
            className="text-sm font-semibold text-[#2B5B84] hover:text-[#1A2B3C] transition-colors whitespace-nowrap"
          >
            {t.browseAll}
          </button>
        </div>
        {error && latestListings.length === 0 ? (
          <SectionErrorCard message={localizedError} retryLabel={t.tryAgain} onRetry={onRetry} />
        ) : loading && latestListings.length === 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <BookCardSkeleton key={n} />
            ))}
          </div>
        ) : latestListings.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#4B6075]">{t.emptyLatest}</div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latestListings.map((item) => (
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
        )}
      </section>

      {/* Featured Campus Groups */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-6">
          <h2 className="font-display text-2xl font-bold text-[#1A2B3C]">{t.featuredGroupsTitle}</h2>
          <button
            type="button"
            onClick={() => onNavigate('groups')}
            className="text-sm font-semibold text-[#2B5B84] hover:text-[#1A2B3C] transition-colors whitespace-nowrap"
          >
            {t.allCampusGroups}
          </button>
        </div>
        {error && featuredGroups.length === 0 ? (
          <SectionErrorCard message={localizedError} retryLabel={t.tryAgain} onRetry={onRetry} />
        ) : loading && featuredGroups.length === 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2].map((n) => (
              <div key={n} className="glass-panel rounded-2xl h-48 animate-pulse" />
            ))}
          </div>
        ) : featuredGroups.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#4B6075]">{t.emptyGroups}</div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {featuredGroups.map((group) => (
              <motion.button
                key={group.id}
                type="button"
                whileHover={{ y: -2 }}
                onClick={() => onOpenGroup(group.id)}
                className="glass-panel rounded-2xl overflow-hidden text-start flex flex-col hover:border-[#9EB7CE] transition-colors"
              >
                <div className="relative h-28 w-full overflow-hidden bg-[#EAF0F5]">
                  <img
                    src={group.bannerUrl}
                    alt={group.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1A2B3C]/45 to-transparent" />
                  {group.isPrivate && (
                    <span className="absolute end-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-white/95 border border-[#D9E2EC] px-2 py-0.5 text-[11px] font-medium text-[#8F601A]">
                      <IconLock className="h-3 w-3" stroke={1.75} aria-hidden="true" />
                      {t.privateLabel}
                    </span>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 dir="auto" className="font-display text-base font-semibold text-[#1A2B3C]">
                      {group.name}
                    </h3>
                    <p dir="auto" className="mt-1 text-xs text-[#4B6075] line-clamp-1">
                      {group.institutionName}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs text-[#4B6075]">
                    <span className="inline-flex items-center gap-1">
                      <IconUsers className="h-3.5 w-3.5 text-[#2B5B84]" stroke={1.75} aria-hidden="true" />
                      <span className="font-mono tabular-nums">{group.memberCount ?? 1}</span> {t.membersWord}
                    </span>
                    <span className="font-mono">{translateCity(group.city, lang)}</span>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </section>

      {/* Free Books + Book Requests Dual Showcase */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Free Books */}
          <div className="lg:col-span-7">
            <div className="flex items-end justify-between gap-4 mb-5">
              <h2 className="font-display text-2xl font-bold text-[#1A2B3C]">{t.freeBooksTitle}</h2>
              <button
                type="button"
                onClick={() => onNavigate('free')}
                className="text-sm font-semibold text-[#2E6B4E] hover:text-[#1A2B3C] transition-colors whitespace-nowrap"
              >
                {t.exploreFreeBooks}
              </button>
            </div>
            {error && freeListings.length === 0 ? (
              <SectionErrorCard message={localizedError} retryLabel={t.tryAgain} onRetry={onRetry} />
            ) : loading && freeListings.length === 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <BookCardSkeleton key={n} />
                ))}
              </div>
            ) : freeListings.length === 0 ? (
              <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#4B6075]">{t.emptyFree}</div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                {freeListings.map((item) => (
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
            )}
          </div>

          {/* Book Requests */}
          <div className="lg:col-span-5">
            <div className="flex items-end justify-between gap-4 mb-5">
              <h2 className="font-display text-2xl font-bold text-[#1A2B3C]">{t.bookRequestsTitle}</h2>
              <button
                type="button"
                onClick={onPostRequest}
                className="text-sm font-semibold text-[#2B5B84] hover:text-[#1A2B3C] transition-colors whitespace-nowrap"
              >
                {t.postARequest}
              </button>
            </div>
            {error && activeRequests.length === 0 ? (
              <SectionErrorCard message={localizedError} retryLabel={t.tryAgain} onRetry={onRetry} />
            ) : (
              <div className="glass-panel rounded-2xl p-5 space-y-4">
                {loading && activeRequests.length === 0 ? (
                  <div className="space-y-3 py-2">
                    <div className="h-12 rounded-xl bg-[#EAF0F5] animate-pulse" />
                    <div className="h-12 rounded-xl bg-[#EAF0F5] animate-pulse" />
                  </div>
                ) : activeRequests.length === 0 ? (
                  <p className="text-sm text-[#4B6075] py-3 text-center">{t.emptyRequests}</p>
                ) : (
                  activeRequests.map((req) => (
                    <div key={req.id} className="border-b border-[#E6ECF2] pb-3.5 last:border-none last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 dir="auto" className="text-sm font-semibold text-[#1A2B3C]">
                            {req.book_name}
                          </h3>
                          <p className="mt-1 text-xs text-[#4B6075]">
                            <span dir="auto">{req.subject}</span> · <span dir="auto">{req.course_info}</span> ·{' '}
                            {translateCity(req.city, lang)}
                          </p>
                        </div>
                        <span
                          dir="ltr"
                          className="font-mono tabular-nums text-xs font-semibold text-[#2B5B84] whitespace-nowrap"
                        >
                          {req.budget_pkr > 0 ? `PKR ${req.budget_pkr}` : t.donationLabel}
                        </span>
                      </div>
                    </div>
                  ))
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('requests')}
                  className="w-full rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] py-2.5 text-xs font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5] transition-colors flex items-center justify-center gap-2 min-h-[42px]"
                >
                  <IconClipboardList className="h-4 w-4 text-[#2B5B84]" stroke={1.75} aria-hidden="true" />
                  <span>{t.viewAndRespondRequests}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Popular Cities + Trust & Safety */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1A2B3C] mb-5">{t.popularCitiesTitle}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {POPULAR_CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => onSelectCity(city)}
                className="glass-panel rounded-2xl px-4 py-4 text-start hover:border-[#9EB7CE] transition-colors flex items-center gap-3 min-h-[60px]"
              >
                <IconMapPin className="h-4 w-4 text-[#2B5B84] shrink-0" stroke={1.75} aria-hidden="true" />
                <span className="text-sm font-semibold text-[#1A2B3C]">{translateCity(city, lang)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold text-[#1A2B3C] mb-6">{t.trustTitle}</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="flex items-start gap-3.5">
              <IconShieldCheck className="h-6 w-6 text-[#2B5B84] shrink-0 mt-0.5" stroke={1.75} aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-semibold text-[#1A2B3C]">{t.trustCard1Title}</h3>
                <p className="mt-1 text-sm text-[#4B6075] leading-relaxed">
                  {t.trustCard1BodyPre}
                  <span dir="ltr" className="font-mono text-xs font-semibold text-[#2B5B84]">
                    .edu.pk
                  </span>
                  {t.trustCard1BodyPost}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <IconFlask className="h-6 w-6 text-[#2E6B4E] shrink-0 mt-0.5" stroke={1.75} aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-semibold text-[#1A2B3C]">{t.trustCard2Title}</h3>
                <p className="mt-1 text-sm text-[#4B6075] leading-relaxed">{t.trustCard2Body}</p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <IconAlertTriangle className="h-6 w-6 text-[#8F601A] shrink-0 mt-0.5" stroke={1.75} aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-semibold text-[#1A2B3C]">{t.trustCard3Title}</h3>
                <p className="mt-1 text-sm text-[#4B6075] leading-relaxed">{t.safetyMessage}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
