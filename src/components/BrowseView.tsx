import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { IconAdjustmentsHorizontal, IconBook2, IconRotate, IconSearch, IconX } from '@tabler/icons-react';
import { motion } from 'motion/react';
import {
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  LISTING_TYPES,
  PAKISTAN_LOCATIONS,
  TRANSLATIONS,
  translateApiError,
  translateCategory,
  translateCity,
  translateCondition,
  translateListingType,
  translateProvince,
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
  onUrlSync?: (filters: { q: string; category: string; city: string }) => void;
  onOpenListing: (id: string) => void;
  onToggleSave: (id: string) => void;
  onRetry: () => void;
  onSellClick: () => void;
}

function clampNonNegativeInput(raw: string): string {
  if (raw === '') return '';
  const num = Number(raw);
  if (!Number.isFinite(num)) return '';
  return String(Math.max(0, Math.floor(num)));
}

function preventNegativeNumberKeys(e: KeyboardEvent<HTMLInputElement>) {
  if (['-', 'e', 'E', '+'].includes(e.key)) {
    e.preventDefault();
  }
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
  onUrlSync,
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

  useEffect(() => {
    if (mode === 'free' && sort !== 'latest') {
      setSort('latest');
    }
  }, [mode, sort]);

  useEffect(() => {
    if (mode === 'buy' && onUrlSync) {
      onUrlSync({ q: query, category, city });
    }
  }, [mode, query, category, city, onUrlSync]);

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
    const minP = minPrice !== '' ? Math.max(0, Number(minPrice)) : null;
    const maxP = maxPrice !== '' ? Math.max(0, Number(maxPrice)) : null;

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

    if (mode !== 'free' && sort === 'price_asc') return [...list].sort((a, b) => a.pricePkr - b.pricePkr);
    if (mode !== 'free' && sort === 'price_desc') return [...list].sort((a, b) => b.pricePkr - a.pricePkr);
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
      className="mx-auto max-w-7xl px-4 py-8 pb-24 md:pb-12 sm:px-6"
    >
      {/* Header & Search */}
      <div className="glass-panel rounded-3xl p-6 mb-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A2B3C]">
              {mode === 'free' ? t.freeTitle : t.browseTitle}
            </h1>
            <p className="mt-1 text-sm text-[#4B6075]">{mode === 'free' ? t.freeSub : t.browseSub}</p>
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
            <span>{filtersOpen ? t.hideFilters : t.filtersTitle}</span>
          </button>
        </div>

        {/* Search & Sort Bar */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <label htmlFor="browse-search-input" className="sr-only">
              {t.searchBooksAria}
            </label>
            <IconSearch
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B6075]"
              stroke={1.75}
              aria-hidden="true"
            />
            <input
              id="browse-search-input"
              type="search"
              aria-label={t.searchBooksAria}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="glass-input w-full rounded-xl py-2.5 ps-10 pe-4 text-sm min-h-[44px]"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="browse-sort-select" className="sr-only">
              {t.sortListingsAria}
            </label>
            <select
              id="browse-sort-select"
              aria-label={t.sortListingsAria}
              value={sort}
              onChange={(e) => setSort(e.target.value as 'latest' | 'price_asc' | 'price_desc')}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
            >
              <option value="latest">{t.sortLatest}</option>
              {mode !== 'free' && (
                <>
                  <option value="price_asc">{t.sortPriceAsc}</option>
                  <option value="price_desc">{t.sortPriceDesc}</option>
                </>
              )}
            </select>
          </div>
        </div>
      </div>

      {/* Main Layout: Sidebar Filters + Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className={`${filtersOpen ? 'block' : 'hidden'} md:block lg:col-span-3`}>
          <div className="glass-panel rounded-2xl p-5 space-y-4 sticky top-20">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#1A2B3C]">{t.filtersTitle}</h2>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2B5B84] hover:text-[#1A2B3C]"
              >
                <IconRotate className="h-3.5 w-3.5" stroke={1.75} />
                {t.resetFilters}
              </button>
            </div>

            <div>
              <label htmlFor="filter-category" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.categoryLabel}
              </label>
              <select
                id="filter-category"
                aria-label={t.categoryLabel}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
              >
                <option value="">{t.allCategories}</option>
                {BOOK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {translateCategory(c, lang)}
                  </option>
                ))}
              </select>
            </div>

            {mode !== 'free' && (
              <div>
                <label htmlFor="filter-listing-type" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                  {t.listingTypeLabel}
                </label>
                <select
                  id="filter-listing-type"
                  aria-label={t.listingTypeLabel}
                  value={listingType}
                  onChange={(e) => setListingType(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
                >
                  <option value="">{t.allTypes}</option>
                  {LISTING_TYPES.map((lt) => (
                    <option key={lt} value={lt}>
                      {translateListingType(lt, lang)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="filter-condition" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.conditionLabel}
              </label>
              <select
                id="filter-condition"
                aria-label={t.conditionLabel}
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
              >
                <option value="">{t.anyCondition}</option>
                {BOOK_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {translateCondition(c, lang)}
                  </option>
                ))}
              </select>
            </div>

            {mode !== 'free' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="filter-min-pkr" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                    {t.minPkr}
                  </label>
                  <input
                    id="filter-min-pkr"
                    aria-label={t.minPkr}
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={minPrice}
                    onKeyDown={preventNegativeNumberKeys}
                    onChange={(e) => setMinPrice(clampNonNegativeInput(e.target.value))}
                    placeholder="0"
                    dir="ltr"
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono min-h-[40px]"
                  />
                </div>
                <div>
                  <label htmlFor="filter-max-pkr" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                    {t.maxPkr}
                  </label>
                  <input
                    id="filter-max-pkr"
                    aria-label={t.maxPkr}
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={maxPrice}
                    onKeyDown={preventNegativeNumberKeys}
                    onChange={(e) => setMaxPrice(clampNonNegativeInput(e.target.value))}
                    placeholder="5000"
                    dir="ltr"
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono min-h-[40px]"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="filter-province" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.provinceLabel}
              </label>
              <select
                id="filter-province"
                aria-label={t.provinceLabel}
                value={province}
                onChange={(e) => {
                  setProvince(e.target.value);
                  setCity('');
                  setArea('');
                }}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
              >
                <option value="">{t.allPakistan}</option>
                {PAKISTAN_LOCATIONS.map((p) => (
                  <option key={p.province} value={p.province}>
                    {translateProvince(p.province, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-city" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.cityLabel}
              </label>
              <select
                id="filter-city"
                aria-label={t.cityLabel}
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setArea('');
                }}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
              >
                <option value="">{t.allCities}</option>
                {citiesForProvince.map((c) => (
                  <option key={c.city} value={c.city}>
                    {translateCity(c.city, lang)}
                  </option>
                ))}
              </select>
            </div>

            {areasForCity.length > 0 && (
              <div>
                <label htmlFor="filter-area" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                  {t.areaLabel}
                </label>
                <select
                  id="filter-area"
                  aria-label={t.areaLabel}
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
                >
                  <option value="">{t.allAreas}</option>
                  {areasForCity.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="filter-campus-group" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.campusGroupFilterLabel}
              </label>
              <select
                id="filter-campus-group"
                aria-label={t.campusGroupFilterLabel}
                value={campusGroupId}
                onChange={(e) => setCampusGroupId(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[40px]"
              >
                <option value="">{t.allInstitutions}</option>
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
              {t.showingPrefix} <strong className="font-mono text-[#1A2B3C]">{filtered.length}</strong>{' '}
              {filtered.length === 1 ? t.bookSingular : t.bookPlural}
            </span>
          </div>

          {error ? (
            <div className="glass-panel rounded-2xl p-8 text-center">
              <p className="text-sm text-[#9B3439]">{translateApiError(error, lang)}</p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-4 rounded-xl bg-[#2B5B84] px-4 py-2 text-xs font-semibold text-white hover:bg-[#204668]"
              >
                {t.tryAgain}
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
              <h3 className="font-display text-lg font-semibold text-[#1A2B3C]">{t.noBooksTitle}</h3>
              <p className="mt-1 text-sm text-[#4B6075]">{t.noBooksSub}</p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={resetAll}
                  className="rounded-xl border border-[#CBD6E2] bg-[#F4F6F8] px-4 py-2 text-xs font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5]"
                >
                  {t.clearFilters}
                </button>
                <button
                  type="button"
                  onClick={onSellClick}
                  className="rounded-xl bg-[#2B5B84] px-4 py-2 text-xs font-semibold text-white hover:bg-[#204668]"
                >
                  {t.navSell}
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
                  lang={lang}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
