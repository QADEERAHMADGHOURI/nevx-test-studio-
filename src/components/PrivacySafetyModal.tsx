import { IconShieldCheck, IconX } from '@tabler/icons-react';
import { motion } from 'motion/react';

interface PrivacySafetyModalProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacySafetyModal({ open, onClose }: PrivacySafetyModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A2B3C]/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Nevx Store Privacy Policy and Safety Rules"
        className="glass-panel-strong w-full max-w-lg rounded-3xl p-6 space-y-4 max-h-[85vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IconShieldCheck className="h-5 w-5 text-[#2B5B84]" stroke={1.75} />
            <h2 className="font-display text-xl font-bold text-[#1A2B3C]">Privacy & Safety Policy</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy policy"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF0F5] text-[#4B6075] hover:text-[#1A2B3C]"
          >
            <IconX className="h-4 w-4" stroke={1.75} />
          </button>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-[#4B6075] leading-relaxed">
          <p>
            <strong className="text-[#1A2B3C]">Location Privacy:</strong> Nevx Store displays only your City and Area/Colony
            (never your exact house or street address).
          </p>
          <p>
            <strong className="text-[#1A2B3C]">Phone Number Protection:</strong> Seller phone numbers are encrypted at rest
            and omitted from all public listings and search results. Numbers are revealed only when an authenticated
            user clicks Contact Seller (rate-limited and logged).
          </p>
          <p>
            <strong className="text-[#1A2B3C]">Campus ID Verification Documents:</strong> Uploaded student or teacher ID
            cards are encrypted with AES-256-GCM, accessible only to authorized platform reviewers, and permanently
            deleted immediately after review or within 30 days.
          </p>
          <p>
            <strong className="text-[#1A2B3C]">Safe Handover Guidelines:</strong> Meet in a public campus library, main gate,
            or university café. Never share OTP codes, passwords, or bank PINs. Nevx Store does not collect bank cards
            or handle payments directly.
          </p>
          <p>
            <strong className="text-[#1A2B3C]">Data Deletion:</strong> You may permanently delete your account, listings,
            saved books, and verification records anytime from Profile & Verification Settings.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
