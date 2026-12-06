import { useMemo, useState } from 'react';
import { IconAdjustmentsHorizontal, IconBook2, IconRotate, IconSearch, IconX } from '@tabler/icons-react';
import { motion } from 'motion/react';
import {
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  LISTING_TYPES,
  PAKISTAN_LOCATIONS,
  TRANSLATIONS,
  type LanguageCode,
} from '../lib/pakistanData';
import type { BookListing, CampusGroup } from '../types/marketplace';
import { BookCard, BookCardSkeleton } from './BookCard';

interface BrowseViewProps {
  mode: 'buy' | 'free';
  lang: LanguageCode;
  listings: BookListing[];
  groups: CampusGroup[];
  loading: boolean;
  error: string | null;
  initialQuery?: string;
  initialCategory?: string;
  initialCity?: string;
  onOpenListing: (id: string) => void;
  onToggleSave: (id: string) => void;
  onRetry: () => void;
  onSellClick: () => void;
}

export function BrowseView({
  mode,
  lang,
  listings,
  groups,
  loading,
  error,
  initialQuery = '',
  initialCategory = '',
  initialCity = '',
  onOpenListing,
  onToggleSave,
  onRetry,
  onSellClick,
}: BrowseViewProps) {
  const t = TRANSLATIONS[lang];
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [condition, setCondition] = useState('');
  const [listingType, setListingType] = useState(mode === 'free' ? 'Free/Donate' : '');
  const [province, setProvince] = useState('');
  const [city, setCity] = useState(initialCity);
  const [area, setArea] = useState('');
  const [campusGroupId, setCampusGroupId] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState<'latest' | 'price_asc' | 'price_desc'>('latest');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const citiesForProvince = useMemo(() => {
    if (!province) return PAKISTAN_LOCATIONS.flatMap((p) => p.cities);
    return PAKISTAN_LOCATIONS.find((p) => p.province === province)?.cities ?? [];
  }, [province]);

  const areasForCity = useMemo(() => {
    if (!city) return [];
    return citiesForProvince.find((c) => c.city === city)?.areas ?? [];
  }, [city, citiesForProvince]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minP = minPrice !== '' ? Number(minPrice) : null;
    const maxP = maxPrice !== '' ? Number(maxPrice) : null;

    const list = listings.filter((item) => {
      if (mode === 'free' && item.listingType !== 'Free/Donate' && item.pricePkr !== 0) return false;
      if (q) {
        const hay = `${item.title} ${item.author} ${item.category} ${item.description} ${item.city} ${item.area} ${item.groupName ?? ''} ${item.sellerInstitution ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category && item.category !== category) return false;
      if (condition && item.condition !== condition) return false;
      if (mode !== 'free' && listingType && item.listingType !== listingType) return false;
      if (province && item.province !== province) return false;
      if (city && item.city !== city) return false;
      if (area && item.area !== area) return false;
      if (campusGroupId && item.campusGroupId !== campusGroupId) return false;
      if (minP !== null && Number.isFinite(minP) && item.pricePkr < minP) return false;
      if (maxP !== null && Number.isFinite(maxP) && item.pricePkr > maxP) return false;
      return true;
    });

    if (sort === 'price_asc') return [...list].sort((a, b) => a.pricePkr - b.pricePkr);
    if (sort === 'price_desc') return [...list].sort((a, b) => b.pricePkr - a.pricePkr);
    return [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [listings, mode, query, category, condition, listingType, province, city, area, campusGroupId, minPrice, maxPrice, sort]);

  const resetAll = () => {
    setQuery('');
    setCategory('');
    setCondition('');
    setListingType(mode === 'free' ? 'Free/Donate' : '');
    setProvince('');
    setCity('');
    setArea('');
    setCampusGroupId('');
    setMinPrice('');
    setMaxPrice('');
    setSort('latest');
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-7xl px-4 py-8 pb-24 sm:px-6"
    >
      {/* Header & Search */}
      <div className="glass-panel rounded-3xl p-6 mb-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A2B3C]">
              {mode === 'free' ? 'Free Books & Student Donations' : 'Browse Student Books'}
            </h1>
            <p className="mt-1 text-sm text-[#4B6075]">
              {mode === 'free'
                ? 'Reserve donated textbooks for free campus pickup. One active reservation per book.'
                : 'Filter by academic track, city, area, condition, Campus Group, or price in PKR.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#CBD6E2] bg-[#F8FAFC] px-4 py-2.5 text-sm font-medium text-[#1A2B3C] hover:bg-[#EAF0F5] md:hidden min-h-[44px]"
          >
            {filtersOpen ? (
              <IconX className="h-4 w-4 text-[#2B5B84]" stroke={1.75} />
            ) : (
              <IconAdjustmentsHorizontal className="h-4 w-4 text-[#2B5B84]" stroke={1.75} />
            )}
            <span>{filtersOpen ? 'Hide Filters' : 'Filters'}</span>
          </button>
        </div>

        {/* Search & Sort Bar */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B6075]" stroke={1.75} />
            <input
              type="search"
              aria-label="Search books"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="glass-input w-full rounded-xl py-2.5 pl-10 pr-4 text-sm min-h-[44px]"
            />
          </div>
          <div className="sm:col-span-4">
            <select
              aria-label="Sort listings"
              value={sort}
              onChange={(e) => setSort(e.target.value as any)}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
            >
              <option value="latest">Sort: Latest First</option>
              <option value="price_asc">Sort: Price Low to High</option>
              <option value="price_desc">Sort: Price High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Layout: Sidebar Filters + Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className={`${filtersOpen ? 'block' : 'hidden'} md:block lg:col-span-3`}>
          <div className="glass-panel rounded-2xl p-5 space-y-4 sticky top-20">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#1A2B3C]">Filters</h2>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2B5B84] hover:text-[#1A2B3C]"
              >
                <IconRotate className="h-3.5 w-3.5" stroke={1.75} />
                Reset
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B6075] mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
              >
                <option value="">All Categories</option>
                {BOOK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {mode !== 'free' && (
              <div>
                <label className="block text-xs font-medium text-[#4B6075] mb-1.5">Listing Type</label>
                <select
                  value={listingType}
                  onChange={(e) => setListingType(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
                >
                  <option value="">All Types</option>
                  {LISTING_TYPES.map((lt) => (
                    <option key={lt} value={lt}>
                      {lt}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#4B6075] mb-1.5">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
              >
                <option value="">Any Condition</option>
                {BOOK_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {mode !== 'free' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-[#4B6075] mb-1.5">Min PKR</label>
                  <input
                    type="number"
                    min={0}
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="0"
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B6075] mb-1.5">Max PKR</label>
                  <input
                    type="number"
                    min={0}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="5000"
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono min-h-[40px]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#4B6075] mb-1.5">Province</label>
              <select
                value={province}
                onChange={(e) => {
                  setProvince(e.target.value);
                  setCity('');
                  setArea('');
                }}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
              >
                <option value="">All Pakistan</option>
                {PAKISTAN_LOCATIONS.map((p) => (
                  <option key={p.province} value={p.province}>
                    {p.province}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B6075] mb-1.5">City</label>
              <select
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setArea('');
                }}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
              >
                <option value="">All Cities</option>
                {citiesForProvince.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city}
                  </option>
                ))}
              </select>
            </div>

            {areasForCity.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-[#4B6075] mb-1.5">Area / Colony</label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
                >
                  <option value="">All Areas</option>
                  {areasForCity.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#4B6075] mb-1.5">Campus Group</label>
              <select
                value={campusGroupId}
                onChange={(e) => setCampusGroupId(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
              >
                <option value="">All Institutions</option>
                {groups
                  .filter((g) => g.approvalStatus === 'approved')
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9">
          <div className="mb-4 flex items-center justify-between text-xs text-[#4B6075]">
            <span>
              Showing <strong className="font-mono text-[#1A2B3C]">{filtered.length}</strong> book
              {filtered.length === 1 ? '' : 's'}
            </span>
          </div>

          {error ? (
            <div className="glass-panel rounded-2xl p-8 text-center">
              <p className="text-sm text-[#9B3439]">{error}</p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-4 rounded-xl bg-[#2B5B84] px-4 py-2 text-xs font-semibold text-white hover:bg-[#204668]"
              >
                Try Again
              </button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <BookCardSkeleton key={n} />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center">
              <IconBook2 className="mx-auto h-10 w-10 text-[#2B5B84] mb-3" stroke={1.75} />
              <h3 className="font-display text-lg font-semibold text-[#1A2B3C]">No books found here yet</h3>
              <p className="mt-1 text-sm text-[#4B6075]">
                Try clearing some filters, or post a book for students in your city.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={resetAll}
                  className="rounded-xl border border-[#CBD6E2] bg-[#F4F6F8] px-4 py-2 text-xs font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5]"
                >
                  Clear Filters
                </button>
                <button
                  type="button"
                  onClick={onSellClick}
                  className="rounded-xl bg-[#2B5B84] px-4 py-2 text-xs font-semibold text-white hover:bg-[#204668]"
                >
                  Sell a book
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((item) => (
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
        </div>
      </div>
    </motion.section>
  );
}
