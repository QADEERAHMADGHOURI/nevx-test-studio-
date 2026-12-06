import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  IconAlertCircle,
  IconCircleCheck,
  IconPhotoPlus,
  IconShieldCheck,
  IconTrash,
  IconUpload,
} from '@tabler/icons-react';
import { motion } from 'motion/react';
import { apiFetch, ApiError, fileToBase64 } from '../lib/api';
import {
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  GENERATED_IMAGES,
  LISTING_TYPES,
  PAKISTAN_LOCATIONS,
  TRANSLATIONS,
  translateCategory,
  translateCity,
  translateCondition,
  translateListingType,
  translateProvince,
  type LanguageCode,
} from '../lib/pakistanData';
import { validateListingInput } from '../lib/security';
import type { CampusGroup, UserProfile } from '../types/marketplace';

interface SellBookViewProps {
  lang: LanguageCode;
  user: UserProfile | null;
  groups: CampusGroup[];
  onOpenAuth: () => void;
  onCreated: (listingId: string) => void;
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

const SAMPLE_COVERS = [
  { label: 'CS / University', url: GENERATED_IMAGES.bookAlgorithms },
  { label: 'College / Notes', url: GENERATED_IMAGES.bookPhysics },
  { label: 'Entry Test / Past Papers', url: GENERATED_IMAGES.bookMdcat },
  { label: 'Novels / Literature', url: GENERATED_IMAGES.bookLiterature },
];

export function SellBookView({ lang, user, groups, onOpenAuth, onCreated, onToast }: SellBookViewProps) {
  const t = TRANSLATIONS[lang];
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState<string>(BOOK_CATEGORIES[2]);
  const [description, setDescription] = useState('');
  const [listingType, setListingType] = useState<'For Sale' | 'Free/Donate' | 'Exchange'>('For Sale');
  const [pricePkr, setPricePkr] = useState('');
  const [condition, setCondition] = useState<string>(BOOK_CONDITIONS[1]);
  const [province, setProvince] = useState('Punjab');
  const [city, setCity] = useState(user?.city || 'Faisalabad');
  const [area, setArea] = useState(user?.area || 'Peoples Colony');
  const [phone, setPhone] = useState(user?.phone || '');
  const [visibility, setVisibility] = useState<'public' | 'group'>('public');
  const [campusGroupId, setCampusGroupId] = useState('');
  const [photos, setPhotos] = useState<string[]>([GENERATED_IMAGES.bookAlgorithms]);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const citiesForProvince = useMemo(
    () => PAKISTAN_LOCATIONS.find((p) => p.province === province)?.cities ?? [],
    [province],
  );
  const areasForCity = useMemo(
    () => citiesForProvince.find((c) => c.city === city)?.areas ?? [],
    [city, citiesForProvince],
  );

  const approvedMemberGroups = groups.filter(
    (g) => g.approvalStatus === 'approved' && (g.myMembership?.status === 'approved' || !g.isPrivate),
  );

  const detailsDone = title.trim().length >= 3 && author.trim().length >= 2 && description.trim().length >= 10;
  const photosDone = photos.length > 0;
  const locationDone =
    (listingType === 'Free/Donate' || Number(pricePkr) >= 0) &&
    city.trim().length >= 2 &&
    area.trim().length >= 2 &&
    phone.trim().length >= 10;

  const guidedSteps = [
    { num: '01', label: t.step1Label, done: detailsDone },
    { num: '02', label: t.step2Label, done: photosDone },
    { num: '03', label: t.step3Label, done: locationDone },
    { num: '04', label: t.step4Label, done: detailsDone && photosDone && locationDone },
  ];

  const handleListingTypeChange = (nextType: 'For Sale' | 'Free/Donate' | 'Exchange') => {
    setListingType(nextType);
    if (nextType === 'Free/Donate') {
      setPricePkr('0');
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy.pricePkr;
        return copy;
      });
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      onToast('Only JPG, PNG, and WebP photos are allowed.', 'error');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      onToast('Book photo must be smaller than 2.5 MB.', 'error');
      return;
    }

    setUploading(true);
    try {
      const base64 = await fileToBase64(file);
      const res = await apiFetch<{ url: string }>('/api/uploads', {
        method: 'POST',
        body: JSON.stringify({ fileBase64: base64, purpose: 'listing' }),
      });
      setPhotos((prev) => [res.url, ...prev].slice(0, 5));
      onToast('Book photo uploaded securely.', 'success');
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Unable to upload photo.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);

    if (!user) {
      onOpenAuth();
      return;
    }

    const effectivePrice = listingType === 'Free/Donate' ? 0 : pricePkr;
    const clientCheck = validateListingInput({
      title,
      author,
      category,
      description,
      pricePkr: effectivePrice,
      condition,
      listingType,
      visibility,
      campusGroupId: campusGroupId || null,
      province,
      city,
      area,
      phone,
      photos,
    });

    if (!clientCheck.ok) {
      setFieldErrors(clientCheck.errors);
      setFormError(t.pleaseCorrectFields);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await apiFetch<{ ok: boolean; id: string }>('/api/listings', {
        method: 'POST',
        body: JSON.stringify(clientCheck.data),
      });
      onToast('Your book listing is now live on Nevx Store.', 'success');
      onCreated(res.id);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
        setFormError(err.message);
      } else {
        setFormError(t.loadErrorBanner);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-12 pb-24 sm:px-6">
        <div className="glass-panel rounded-3xl p-8 text-center">
          <IconShieldCheck className="mx-auto h-10 w-10 text-[#2B5B84] mb-3" stroke={1.75} />
          <h1 className="font-display text-2xl font-bold text-[#1A2B3C]">{t.sellSignInTitle}</h1>
          <p className="mt-2 text-sm text-[#4B6075] leading-relaxed">{t.sellSignInSub}</p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-6 rounded-xl bg-[#2B5B84] px-6 py-3 text-sm font-semibold text-white hover:bg-[#204668] transition min-h-[44px]"
          >
            {t.sellSignInCta}
          </button>
        </div>
      </section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-4xl px-4 py-8 pb-24 sm:px-6"
    >
      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D9E2EC] pb-5 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A2B3C]">{t.sellPageTitle}</h1>
            <p className="mt-1 text-sm text-[#4B6075]">{t.sellPageSub}</p>
          </div>
          {listingType === 'Free/Donate' && (
            <span className="glass-free-badge rounded-xl px-3.5 py-1.5 font-mono text-xs font-bold tracking-wide">
              {t.freeZeroBadge}
            </span>
          )}
        </div>

        {/* Guided 4-Step Progress Bar */}
        <ol className="mb-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4" aria-label="Listing progress steps">
          {guidedSteps.map((step) => (
            <li
              key={step.num}
              className={`rounded-xl border px-3.5 py-2.5 transition-colors ${
                step.done
                  ? 'border-[#BFD2E4] bg-[#E4EDF5] text-[#1A2B3C]'
                  : 'border-[#D9E2EC] bg-[#F8FAFC] text-[#4B6075]'
              }`}
            >
              <span className="font-mono text-[11px] font-semibold text-[#2B5B84]">{step.num}</span>
              <p className="mt-0.5 text-xs font-semibold">{step.label}</p>
            </li>
          ))}
        </ol>

        {formError && (
          <div
            role="alert"
            dir="auto"
            className="mb-6 flex items-start gap-2.5 rounded-xl border border-[#E5C1C3] bg-[#FAEDED] px-4 py-3 text-sm text-[#9B3439]"
          >
            <IconAlertCircle className="h-5 w-5 shrink-0 text-[#B34248] mt-0.5" stroke={1.75} />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* Listing Type Selector */}
          <div>
            <span className="block text-sm font-semibold text-[#1A2B3C] mb-2">{t.listingTypeLabel}</span>
            <div className="grid grid-cols-3 gap-2.5">
              {LISTING_TYPES.map((lt) => {
                const active = listingType === lt;
                return (
                  <button
                    key={lt}
                    type="button"
                    onClick={() => handleListingTypeChange(lt)}
                    className={`rounded-xl border px-3 py-3 text-xs sm:text-sm font-semibold transition-colors min-h-[44px] ${
                      active
                        ? lt === 'Free/Donate'
                          ? 'bg-[#2E6B4E] border-[#2E6B4E] text-white'
                          : 'bg-[#2B5B84] border-[#2B5B84] text-white'
                        : 'bg-[#F8FAFC] border-[#CBD6E2] text-[#4B6075] hover:text-[#1A2B3C] hover:bg-[#EAF0F5]'
                    }`}
                  >
                    {translateListingType(lt, lang)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Book Title & Author */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sell-title" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.bookTitleLabel}
              </label>
              <input
                id="sell-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.bookTitlePlaceholder}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
              />
              {fieldErrors.title && (
                <p dir="auto" className="mt-1 text-xs text-[#9B3439]">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="sell-author" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.authorPublisherLabel}
              </label>
              <input
                id="sell-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder={t.authorPublisherPlaceholder}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
              />
              {fieldErrors.author && (
                <p dir="auto" className="mt-1 text-xs text-[#9B3439]">
                  {fieldErrors.author}
                </p>
              )}
            </div>
          </div>

          {/* Category, Condition, Price */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="sell-category" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.categoryLabel} *
              </label>
              <select
                id="sell-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
              >
                {BOOK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {translateCategory(c, lang)}
                  </option>
                ))}
              </select>
              {fieldErrors.category && (
                <p dir="auto" className="mt-1 text-xs text-[#9B3439]">
                  {fieldErrors.category}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="sell-condition" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.conditionLabel} *
              </label>
              <select
                id="sell-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
              >
                {BOOK_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {translateCondition(c, lang)}
                  </option>
                ))}
              </select>
              {fieldErrors.condition && (
                <p dir="auto" className="mt-1 text-xs text-[#9B3439]">
                  {fieldErrors.condition}
                </p>
              )}
            </div>

            {listingType !== 'Free/Donate' ? (
              <div>
                <label htmlFor="sell-price" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                  {listingType === 'Exchange' ? t.estValuePkrLabel : t.pricePkrLabel}
                </label>
                <input
                  id="sell-price"
                  type="number"
                  dir="ltr"
                  min={listingType === 'Exchange' ? 0 : 1}
                  max={200000}
                  step={1}
                  inputMode="numeric"
                  value={pricePkr}
                  onKeyDown={(e) => {
                    if (['-', 'e', 'E', '+'].includes(e.key)) e.preventDefault();
                  }}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '') {
                      setPricePkr('');
                      return;
                    }
                    const n = Number(raw);
                    if (Number.isFinite(n)) setPricePkr(String(Math.min(200000, Math.max(0, Math.floor(n)))));
                  }}
                  placeholder="1200"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono min-h-[44px]"
                />
                {fieldErrors.pricePkr && (
                  <p dir="auto" className="mt-1 text-xs text-[#9B3439]">
                    {fieldErrors.pricePkr}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex items-center rounded-xl border border-[#B5D3C4] bg-[#E6F2EC] px-3.5 py-2.5">
                <IconCircleCheck className="h-4 w-4 text-[#2E6B4E] me-2 shrink-0" stroke={1.85} />
                <span className="text-xs font-semibold text-[#255B41]">{t.willShowFree}</span>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label htmlFor="sell-desc" className="block text-xs font-medium text-[#4B6075] mb-1.5">
              {t.descLabel}
            </label>
            <textarea
              id="sell-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.descPlaceholder}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
            {fieldErrors.description && (
              <p dir="auto" className="mt-1 text-xs text-[#9B3439]">
                {fieldErrors.description}
              </p>
            )}
          </div>

          {/* Photos */}
          <div>
            <span className="block text-xs font-medium text-[#4B6075] mb-2">{t.photosLabel}</span>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#2B5B84] bg-[#E4EDF5] px-4 py-2.5 text-xs font-semibold text-[#2B5B84] hover:bg-[#D7E5F0] min-h-[44px]">
                <IconUpload className="h-4 w-4" stroke={1.75} />
                <span>{uploading ? t.uploading : t.uploadPhoto}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="sr-only"
                />
              </label>

              {SAMPLE_COVERS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => setPhotos((prev) => (prev.includes(sample.url) ? prev : [...prev, sample.url].slice(0, 5)))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD6E2] bg-[#F8FAFC] px-3 py-2 text-xs text-[#4B6075] hover:text-[#1A2B3C] hover:bg-[#EAF0F5] min-h-[40px]"
                >
                  <IconPhotoPlus className="h-3.5 w-3.5 text-[#2B5B84]" stroke={1.75} />
                  <span>
                    {t.useSamplePrefix} {sample.label}
                  </span>
                </button>
              ))}
            </div>

            {photos.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-3">
                {photos.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="relative h-20 w-20 overflow-hidden rounded-xl border border-[#CBD6E2]">
                    <img src={url} alt={`Book preview ${idx + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      aria-label={`Remove photo ${idx + 1}`}
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute end-1 top-1 flex h-6 w-6 items-center justify-center rounded-md bg-white/95 border border-[#CBD6E2] text-[#B34248] hover:bg-[#FAEDED]"
                    >
                      <IconTrash className="h-3.5 w-3.5" stroke={1.75} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {fieldErrors.photos && (
              <p dir="auto" className="mt-1 text-xs text-[#9B3439]">
                {fieldErrors.photos}
              </p>
            )}
          </div>

          {/* Province, City, Area, Phone */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="sell-province" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.provincePakistanLabel}
              </label>
              <select
                id="sell-province"
                value={province}
                onChange={(e) => {
                  const nextProv = e.target.value;
                  setProvince(nextProv);
                  const firstCity = PAKISTAN_LOCATIONS.find((p) => p.province === nextProv)?.cities[0];
                  setCity(firstCity?.city ?? '');
                  setArea(firstCity?.areas[0] ?? '');
                }}
                className="glass-input w-full rounded-xl px-3 py-2.5 text-sm min-h-[44px]"
              >
                {PAKISTAN_LOCATIONS.map((p) => (
                  <option key={p.province} value={p.province}>
                    {translateProvince(p.province, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sell-city" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.cityLabel} *
              </label>
              <select
                id="sell-city"
                value={city}
                onChange={(e) => {
                  const nextCity = e.target.value;
                  setCity(nextCity);
                  const firstArea = citiesForProvince.find((c) => c.city === nextCity)?.areas[0];
                  setArea(firstArea ?? '');
                }}
                className="glass-input w-full rounded-xl px-3 py-2.5 text-sm min-h-[44px]"
              >
                {citiesForProvince.map((c) => (
                  <option key={c.city} value={c.city}>
                    {translateCity(c.city, lang)}
                  </option>
                ))}
              </select>
              {fieldErrors.city && (
                <p dir="auto" className="mt-1 text-xs text-[#9B3439]">
                  {fieldErrors.city}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="sell-area" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.areaColonyLabel}
              </label>
              <input
                id="sell-area"
                list="sell-area-suggestions"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="Peoples Colony"
                className="glass-input w-full rounded-xl px-3 py-2.5 text-sm min-h-[44px]"
              />
              <datalist id="sell-area-suggestions">
                {areasForCity.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
              {fieldErrors.area && (
                <p dir="auto" className="mt-1 text-xs text-[#9B3439]">
                  {fieldErrors.area}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="sell-phone" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.contactPhoneHiddenLabel}
              </label>
              <input
                id="sell-phone"
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03001234567"
                className="glass-input w-full rounded-xl px-3 py-2.5 text-sm font-mono min-h-[44px]"
              />
              {fieldErrors.phone && (
                <p dir="auto" className="mt-1 text-xs text-[#9B3439]">
                  {fieldErrors.phone}
                </p>
              )}
            </div>
          </div>

          {/* Visibility & Campus Group */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-medium text-[#4B6075] mb-1.5">{t.visibilityLabel}</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold min-h-[44px] ${
                    visibility === 'public'
                      ? 'bg-[#2B5B84] border-[#2B5B84] text-white'
                      : 'bg-[#F8FAFC] border-[#CBD6E2] text-[#4B6075] hover:text-[#1A2B3C]'
                  }`}
                >
                  {t.publicStoreOpt}
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('group')}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold min-h-[44px] ${
                    visibility === 'group'
                      ? 'bg-[#2B5B84] border-[#2B5B84] text-white'
                      : 'bg-[#F8FAFC] border-[#CBD6E2] text-[#4B6075] hover:text-[#1A2B3C]'
                  }`}
                >
                  {t.selectedGroupOnlyOpt}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="sell-group" className="block text-xs font-medium text-[#4B6075] mb-1.5">
                {t.campusGroupFilterLabel} {visibility === 'group' ? '*' : t.optionalSuffix}
              </label>
              <select
                id="sell-group"
                value={campusGroupId}
                onChange={(e) => setCampusGroupId(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
              >
                <option value="">{t.noneGeneralPublic}</option>
                {approvedMemberGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({translateCity(g.city, lang)})
                  </option>
                ))}
              </select>
              {fieldErrors.campusGroupId && (
                <p dir="auto" className="mt-1 text-xs text-[#9B3439]">
                  {fieldErrors.campusGroupId}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4 border-t border-[#D9E2EC]">
            <p className="text-xs text-[#4B6075]">{t.sellPrivacyFootNote}</p>
            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              disabled={submitting || uploading}
              className="rounded-xl bg-[#2B5B84] px-6 py-3 text-sm font-semibold text-white hover:bg-[#204668] disabled:opacity-50 transition min-h-[46px] whitespace-nowrap shrink-0"
            >
              {submitting ? t.publishing : t.publishBookListing}
            </motion.button>
          </div>
        </form>
      </div>
    </motion.section>
  );
}
