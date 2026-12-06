import { useRef } from 'react';
import { IconShieldCheck, IconX } from '@tabler/icons-react';
import { motion } from 'motion/react';
import { TRANSLATIONS, type LanguageCode } from '../lib/pakistanData';
import { useModalDialog } from '../lib/useModalDialog';

interface PrivacySafetyModalProps {
  open: boolean;
  lang: LanguageCode;
  onClose: () => void;
}

export function PrivacySafetyModal({ open, lang, onClose }: PrivacySafetyModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useModalDialog(open, dialogRef, onClose);

  if (!open) return null;
  const t = TRANSLATIONS[lang];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A2B3C]/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        ref={dialogRef}
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t.privacyModalTitle}
        tabIndex={-1}
        className="glass-panel-strong w-full max-w-lg rounded-3xl p-6 space-y-4 max-h-[85vh] overflow-y-auto focus:outline-none"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IconShieldCheck className="h-5 w-5 text-[#2B5B84]" stroke={1.75} />
            <h2 className="font-display text-xl font-bold text-[#1A2B3C]">{t.privacyModalTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closePrivacyAria}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF0F5] text-[#4B6075] hover:text-[#1A2B3C]"
          >
            <IconX className="h-4 w-4" stroke={1.75} />
          </button>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-[#4B6075] leading-relaxed">
          <p>
            <strong className="text-[#1A2B3C]">{t.privacyLocTitle}</strong> {t.privacyLocBody}
          </p>
          <p>
            <strong className="text-[#1A2B3C]">{t.privacyPhoneTitle}</strong> {t.privacyPhoneBody}
          </p>
          <p>
            <strong className="text-[#1A2B3C]">{t.privacyIdTitle}</strong> {t.privacyIdBody}
          </p>
          <p>
            <strong className="text-[#1A2B3C]">{t.privacyHandoverTitle}</strong> {t.privacyHandoverBody}
          </p>
          <p>
            <strong className="text-[#1A2B3C]">{t.privacyDeleteTitle}</strong> {t.privacyDeleteBody}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
