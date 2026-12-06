import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import {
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
  IconSchool,
  IconSearch,
  IconAlertTriangle,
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
  onSearch: (query: string) => void;
  onSelectCategory: (category: string) => void;
  onSelectCity: (city: string) => void;
  onNavigate: (page: PageView) => void;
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
  featuredListing,
  gcufGroup,
  freeListing,
  onOpenListing,
  onOpenGroup,
  onNavigateFree,
}: {
  lit: boolean;
  featuredListing?: BookListing;
  gcufGroup?: CampusGroup;
  freeListing?: BookListing;
  onOpenListing: (id: string) => void;
  onOpenGroup: (id: string) => void;
  onNavigateFree: () => void;
}) {
  const featuredTitle = featuredListing?.title || 'Data Structures & Algorithms in C++';
  const featuredPrice = featuredListing ? `PKR ${featuredListing.pricePkr}` : 'PKR 850';
  const featuredLocation = featuredListing ? `${featuredListing.city} · ${featuredListing.area}` : 'Faisalabad · GCUF';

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
              tag: 'University Books',
            },
            {
              img: GENERATED_IMAGES.bookPhysics,
              spine: 'FSc Part II',
              tag: 'College Books',
            },
            {
              img: GENERATED_IMAGES.bookMdcat,
              spine: 'MDCAT Prep',
              tag: 'Entry Test',
            },
            {
              img: GENERATED_IMAGES.bookLiterature,
              spine: 'Urdu Adab',
              tag: 'Novels',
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
                <p className={`font-mono text-[10px] truncate ${lit ? 'text-[#2B5B84] font-semibold' : 'text-[#5A7188]'}`}>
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
          {/* Featured Book Card resting under natural light */}
          <div className="sm:col-span-7">
            <button
              type="button"
              onClick={() => featuredListing && onOpenListing(featuredListing.id)}
              className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                lit
                  ? 'border-[#B8CCE0] bg-white shadow-[0_10px_28px_rgba(26,43,60,0.09)]'
                  : 'border-[#C8D5E2] bg-[#ECF2F8]/90 opacity-75'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-[#D9E2EC] bg-[#EAF0F5]">
                  <img
                    src={featuredListing?.photos?.[0] || GENERATED_IMAGES.bookAlgorithms}
                    alt={featuredTitle}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover ${lit ? 'brightness-100' : 'brightness-90 opacity-75'}`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`font-mono text-[11px] ${lit ? 'text-[#2B5B84] font-medium' : 'text-[#5A7188]'}`}>
                    {featuredLocation}
                  </p>
                  <p className="mt-1 font-display text-sm sm:text-base font-bold text-[#1A2B3C] line-clamp-2">
                    {featuredTitle}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span
                      className={`font-mono tabular-nums text-sm font-bold ${
                        lit ? 'text-[#1A2B3C]' : 'text-[#4B6075]'
                      }`}
                    >
                      {featuredPrice}
                    </span>
                    <span className={`font-mono text-[11px] ${lit ? 'text-[#2B5B84]' : 'text-[#5A7188]'}`}>
                      {featuredListing?.condition || 'Like New'}
                    </span>
                  </div>
                </div>
              </div>
            </button>
          </div>

          {/* Marketplace Slips (GCUF Campus Pin + Free Donation Slip) */}
          <div className="sm:col-span-5 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => gcufGroup && onOpenGroup(gcufGroup.id)}
              className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                lit
                  ? 'border-[#B8CCE0] bg-[#F3F8FC] shadow-xs'
                  : 'border-[#C8D5E2] bg-[#E8EFF6]/85 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`font-mono text-[10px] uppercase tracking-wider font-semibold ${lit ? 'text-[#2B5B84]' : 'text-[#5A7188]'}`}>
                  Campus Group
                </span>
                <IconMapPin className={`h-3.5 w-3.5 ${lit ? 'text-[#2B5B84]' : 'text-[#5A7188]'}`} stroke={1.75} />
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[#1A2B3C] truncate">
                {gcufGroup?.name || 'GCUF Book Exchange'}
              </p>
              <p className="font-mono text-[11px] text-[#4B6075] truncate">
                {gcufGroup?.city || 'Faisalabad'} · Verified peers
              </p>
            </button>

            <button
              type="button"
              onClick={freeListing ? () => onOpenListing(freeListing.id) : onNavigateFree}
              className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                lit
                  ? 'border-[#B5D3C4] bg-[#E6F2EC] shadow-xs'
                  : 'border-[#C8D5E2] bg-[#E8EFF6]/85 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-block rounded-md bg-[#2E6B4E] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  FREE
                </span>
                <span className="font-mono text-[11px] text-[#255B41] font-semibold">PKR 0</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-[#1A2B3C] truncate">
                {freeListing?.title || 'Calculus & Analytical Geometry'}
              </p>
            </button>
          </div>
        </div>

        {/* Desk Baseline Annotation */}
        <div className="flex items-center justify-between border-t border-[#C8D5E2] pt-3 font-mono text-[11px] text-[#4B6075]">
          <span className="truncate">Direct handover · Zero shopkeeper fee</span>
          <span className={lit ? 'text-[#2B5B84] font-medium' : 'text-[#5A7188]'}>Move pointer to reveal</span>
        </div>
      </div>
    </div>
  );
}

export function HomeView({
  lang,
  listings,
  groups,
  requests,
  loading,
  onSearch,
  onSelectCategory,
  onSelectCity,
  onNavigate,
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
    const normalizedX = (xPct - 50) / 50; // -1 to 1
    targetLamp.current = {
      x: xPct,
      y: yPct,
      shiftX: -normalizedX * 10, // Restrained horizontal-only parallax <= 12px
    };
  };

  const handleStagePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    updateLampTarget(e.clientX, e.clientY);
  };

  const handleStageLeave = () => {
    // Softly return lamp to rest near featured book stack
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

  return (
    <div className="space-y-16 pb-20">
      {/* Full-Viewport Calm Library Hero */}
      <section className="relative mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:pt-8">
        <div className="glass-panel rounded-3xl p-6 sm:p-8 lg:p-10 min-h-[calc(100dvh-116px)] flex flex-col justify-between">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch flex-1">
            {/* Left Copy & Search (42% column) */}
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
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7E91]"
                        stroke={1.75}
                        aria-hidden="true"
                      />
                      <input
                        id="hero-search-input"
                        type="search"
                        value={heroQuery}
                        onChange={(e) => setHeroQuery(e.target.value)}
                        placeholder={t.searchPlaceholder}
                        className="glass-input w-full rounded-xl py-3 pl-10 pr-4 text-sm min-h-[46px]"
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
                    <span>Nearby:</span>
                    {(['Faisalabad', 'Lahore', 'Islamabad'] as const).map((cityName) => (
                      <button
                        key={cityName}
                        type="button"
                        onClick={() => onSelectCity(cityName)}
                        className="rounded-lg border border-[#D9E2EC] bg-[#F4F6F8] px-2.5 py-1 font-mono text-[11px] text-[#1A2B3C] hover:border-[#2B5B84] hover:text-[#2B5B84] transition-colors"
                      >
                        {cityName}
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
                    <IconArrowRight className="h-4 w-4" stroke={1.75} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Trust Microcopy */}
              <div className="mt-8 flex items-center gap-2.5 border-t border-[#E6ECF2] pt-4 text-xs text-[#4B6075]">
                <IconShieldCheck className="h-4 w-4 text-[#2E6B4E] shrink-0" stroke={1.9} aria-hidden="true" />
                <span>{t.trustLine}</span>
              </div>
            </div>

            {/* Right Interactive Study Desk Showcase (58% column) */}
            <div
              ref={stageRef}
              onPointerMove={handleStagePointerMove}
              onPointerLeave={handleStageLeave}
              className="reading-lamp-stage relative min-h-[360px] lg:min-h-[470px] lg:col-span-7 overflow-hidden rounded-2xl touch-pan-y"
              aria-label="Interactive calm blue study desk revealing local student book listings"
            >
              {/* Base Shaded Study Desk */}
              <ReadingLampScene
                lit={false}
                featuredListing={featuredHeroListing}
                gcufGroup={gcufHeroGroup}
                freeListing={freeHeroListing}
                onOpenListing={onOpenListing}
                onOpenGroup={onOpenGroup}
                onNavigateFree={() => onNavigate('free')}
              />

              {/* Reading Light Revealed Layer (CSS Mask Spotlight) */}
              <div className="reading-lamp-lit absolute inset-0">
                <ReadingLampScene
                  lit
                  featuredListing={featuredHeroListing}
                  gcufGroup={gcufHeroGroup}
                  freeListing={freeHeroListing}
                  onOpenListing={onOpenListing}
                  onOpenGroup={onOpenGroup}
                  onNavigateFree={() => onNavigate('free')}
                />
              </div>

              {/* Soft Natural Window Light Cone */}
              <div className="reading-lamp-glow pointer-events-none absolute inset-0" />

              {/* Subtle fine-pointer focus ring (native cursor stays visible & usable) */}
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
            View all books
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
                className="glass-panel rounded-2xl p-4 text-left transition-colors hover:border-[#9EB7CE] min-h-[92px] flex flex-col justify-between"
              >
                <CatIcon className="h-5 w-5 text-[#2B5B84]" stroke={1.75} aria-hidden="true" />
                <span className="mt-3 text-sm font-semibold text-[#1A2B3C] leading-snug">{category}</span>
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
            Browse all
          </button>
        </div>
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <BookCardSkeleton key={n} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latestListings.map((item) => (
              <BookCard
                key={item.id}
                listing={item}
                onOpen={onOpenListing}
                onToggleSave={onToggleSave}
                freeLabel={t.freeBadge}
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
            All Campus Groups
          </button>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {featuredGroups.map((group) => (
            <motion.button
              key={group.id}
              type="button"
              whileHover={{ y: -2 }}
              onClick={() => onOpenGroup(group.id)}
              className="glass-panel rounded-2xl overflow-hidden text-left flex flex-col hover:border-[#9EB7CE] transition-colors"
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
                  <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-white/95 border border-[#D9E2EC] px-2 py-0.5 text-[11px] font-medium text-[#8F601A]">
                    <IconLock className="h-3 w-3" stroke={1.75} aria-hidden="true" />
                    Private
                  </span>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#1A2B3C]">{group.name}</h3>
                  <p className="mt-1 text-xs text-[#4B6075] line-clamp-1">{group.institutionName}</p>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs text-[#4B6075]">
                  <span className="inline-flex items-center gap-1">
                    <IconUsers className="h-3.5 w-3.5 text-[#2B5B84]" stroke={1.75} aria-hidden="true" />
                    <span className="font-mono tabular-nums">{group.memberCount ?? 1}</span> members
                  </span>
                  <span className="font-mono">{group.city}</span>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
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
                Explore Free Books
              </button>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              {freeListings.map((item) => (
                <BookCard
                  key={item.id}
                  listing={item}
                  onOpen={onOpenListing}
                  onToggleSave={onToggleSave}
                  freeLabel={t.freeBadge}
                />
              ))}
            </div>
          </div>

          {/* Book Requests */}
          <div className="lg:col-span-5">
            <div className="flex items-end justify-between gap-4 mb-5">
              <h2 className="font-display text-2xl font-bold text-[#1A2B3C]">{t.bookRequestsTitle}</h2>
              <button
                type="button"
                onClick={() => onNavigate('requests')}
                className="text-sm font-semibold text-[#2B5B84] hover:text-[#1A2B3C] transition-colors whitespace-nowrap"
              >
                Post a Request
              </button>
            </div>
            <div className="glass-panel rounded-2xl p-5 space-y-4">
              {activeRequests.map((req) => (
                <div key={req.id} className="border-b border-[#E6ECF2] pb-3.5 last:border-none last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1A2B3C]">{req.book_name}</h3>
                      <p className="mt-1 text-xs text-[#4B6075]">
                        {req.subject} · {req.course_info} · {req.city}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-semibold text-[#2B5B84] whitespace-nowrap">
                      {req.budget_pkr > 0 ? `PKR ${req.budget_pkr}` : 'Donation'}
                    </span>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => onNavigate('requests')}
                className="w-full rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] py-2.5 text-xs font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5] transition-colors flex items-center justify-center gap-2 min-h-[42px]"
              >
                <IconClipboardList className="h-4 w-4 text-[#2B5B84]" stroke={1.75} aria-hidden="true" />
                <span>View & Respond to Student Requests</span>
              </button>
            </div>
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
                className="glass-panel rounded-2xl px-4 py-4 text-left hover:border-[#9EB7CE] transition-colors flex items-center gap-3 min-h-[60px]"
              >
                <IconMapPin className="h-4 w-4 text-[#2B5B84] shrink-0" stroke={1.75} aria-hidden="true" />
                <span className="text-sm font-semibold text-[#1A2B3C]">{city}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="flex items-start gap-3.5">
              <IconShieldCheck className="h-6 w-6 text-[#2B5B84] shrink-0 mt-0.5" stroke={1.75} aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-semibold text-[#1A2B3C]">Verified Students & Teachers</h3>
                <p className="mt-1 text-sm text-[#4B6075] leading-relaxed">
                  Official <span className="font-mono text-xs font-semibold text-[#2B5B84]">.edu.pk</span> domain checks and private
                  encrypted ID review keep campus circles authentic.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <IconFlask className="h-6 w-6 text-[#2E6B4E] shrink-0 mt-0.5" stroke={1.75} aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-semibold text-[#1A2B3C]">City & Area Privacy</h3>
                <p className="mt-1 text-sm text-[#4B6075] leading-relaxed">
                  Home addresses stay private and phone numbers remain hidden until you explicitly tap Contact Seller.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <IconAlertTriangle className="h-6 w-6 text-[#8F601A] shrink-0 mt-0.5" stroke={1.75} aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-semibold text-[#1A2B3C]">Safe Campus Meetups</h3>
                <p className="mt-1 text-sm text-[#4B6075] leading-relaxed">{t.safetyMessage}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
