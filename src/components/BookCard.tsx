import { useState } from 'react';
import { IconBook2, IconBookmark, IconSchool, IconShieldCheck } from '@tabler/icons-react';
import { motion } from 'motion/react';
import {
  TRANSLATIONS,
  translateCategory,
  translateCity,
  translateCondition,
  type LanguageCode,
} from '../lib/pakistanData';
import { formatPricePkr } from '../lib/security';
import type { BookListing } from '../types/marketplace';

interface BookCardProps {
  listing: BookListing;
  onOpen: (id: string) => void;
  onToggleSave: (id: string) => void;
  freeLabel?: string;
  lang?: LanguageCode;
}

export function BookCard({
  listing,
  onOpen,
  onToggleSave,
  freeLabel,
  lang = 'en',
}: BookCardProps) {
  const t = TRANSLATIONS[lang];
  const resolvedFreeLabel = freeLabel ?? t.freeBadge;
  const [imgFailed, setImgFailed] = useState(false);
  const coverUrl = listing.photos?.[0] ?? '';
  const isFree = listing.listingType === 'Free/Donate' || listing.pricePkr === 0;
  const dateLabel = new Date(listing.createdAt).toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-PK', {
    month: 'short',
    day: 'numeric',
  });

  return (
    <motion.article
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className="group glass-panel rounded-2xl overflow-hidden flex flex-col transition-all hover:border-[#9EB7CE] hover:shadow-[0_10px_28px_rgba(26,43,60,0.09)]"
    >
      {/* Image Area */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAF0F5]">
        {coverUrl && !imgFailed ? (
          <img
            src={coverUrl}
            alt={listing.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#EAF0F5] p-4 text-center">
            <IconBook2 className="h-8 w-8 text-[#2B5B84] mb-2" stroke={1.75} aria-hidden="true" />
            <span dir="auto" className="text-xs font-medium text-[#4B6075] line-clamp-2">
              {listing.title}
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#1A2B3C]/45 to-transparent" />

        {/* Semantic FREE badge or Exchange marker */}
        {isFree && (
          <span className="glass-free-badge absolute start-3 top-3 rounded-lg px-2.5 py-1 font-mono text-xs font-bold tracking-wide">
            {resolvedFreeLabel}
          </span>
        )}
        {!isFree && listing.listingType === 'Exchange' && (
          <span className="absolute start-3 top-3 rounded-lg border border-[#BFD2E4] bg-white/95 px-2.5 py-1 font-mono text-xs font-semibold text-[#1A2B3C] shadow-xs">
            {t.exchangeBadge}
          </span>
        )}

        {/* Save Book Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(listing.id);
          }}
          aria-label={listing.isSaved ? `${t.savedBook}: ${listing.title}` : `${t.saveBook}: ${listing.title}`}
          className={`absolute end-2.5 top-2.5 flex h-10 w-10 items-center justify-center rounded-xl border shadow-xs transition-colors ${
            listing.isSaved
              ? 'bg-[#2B5B84] border-[#2B5B84] text-white'
              : 'bg-white/92 border-[#CBD6E2] text-[#1A2B3C] hover:bg-[#EAF0F5]'
          }`}
        >
          <IconBookmark
            className="h-4 w-4"
            stroke={1.85}
            fill={listing.isSaved ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Content Area — Unboxed metadata */}
      <button
        type="button"
        onClick={() => onOpen(listing.id)}
        className="flex flex-1 flex-col justify-between p-4 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2B5B84]"
      >
        <div>
          <p className="font-mono text-[11px] font-medium text-[#2B5B84] truncate">
            {translateCategory(listing.category, lang)}
            <span aria-hidden="true"> · </span>
            {translateCondition(listing.condition, lang)}
          </p>
          <h3
            dir="auto"
            className="mt-1 font-display text-base font-semibold text-[#1A2B3C] line-clamp-2 leading-snug group-hover:text-[#2B5B84] transition-colors"
          >
            {listing.title}
          </h3>
          <p dir="auto" className="mt-1 text-xs text-[#4B6075] truncate">
            {listing.author}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-[#E6ECF2]">
          <div className="flex items-baseline justify-between gap-2">
            <span
              dir="ltr"
              className={`font-mono tabular-nums text-base font-bold ${
                isFree ? 'text-[#255B41]' : 'text-[#1A2B3C]'
              }`}
            >
              {formatPricePkr(listing.pricePkr, listing.listingType, resolvedFreeLabel)}
            </span>
            <span className="font-mono text-xs text-[#6B7E91] whitespace-nowrap">{dateLabel}</span>
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[#4B6075]">
            <span className="truncate">
              {translateCity(listing.city, lang)}
              {listing.area ? `, ${listing.area}` : ''}
            </span>
            <span className="inline-flex items-center gap-1 shrink-0 text-[#1A2B3C]">
              {listing.sellerVerifiedTeacher ? (
                <IconSchool className="h-3.5 w-3.5 text-[#8F601A]" stroke={1.75} aria-label={t.verifiedTeacher} />
              ) : listing.sellerVerifiedStudent ? (
                <IconShieldCheck className="h-3.5 w-3.5 text-[#2B5B84]" stroke={1.75} aria-label={t.verifiedStudent} />
              ) : null}
              <span dir="auto" className="max-w-[96px] truncate">
                {listing.sellerName}
              </span>
            </span>
          </div>

          {listing.groupName && (
            <p className="mt-1 font-mono text-[11px] font-medium text-[#2B5B84] truncate">
              {t.campusPrefix} <span dir="auto">{listing.groupName}</span>
            </p>
          )}
        </div>
      </button>
    </motion.article>
  );
}

export function BookCardSkeleton() {
  return (
    <div className="glass-panel rounded-2xl overflow-hidden animate-pulse">
      <div className="aspect-[4/3] w-full bg-[#E4ECF3]" />
      <div className="p-4 space-y-2.5">
        <div className="h-3 w-1/2 rounded bg-[#E4ECF3]" />
        <div className="h-4 w-5/6 rounded bg-[#DCE5EE]" />
        <div className="h-3 w-1/3 rounded bg-[#E4ECF3]" />
        <div className="pt-3 border-t border-[#E6ECF2] flex justify-between">
          <div className="h-4 w-20 rounded bg-[#DCE5EE]" />
          <div className="h-3 w-12 rounded bg-[#E4ECF3]" />
        </div>
      </div>
    </div>
  );
}
