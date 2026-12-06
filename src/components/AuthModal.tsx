import { useEffect, useRef, useState, type FormEvent } from 'react';
import { signInWithPopup } from 'firebase/auth';
import {
  IconAlertCircle,
  IconArrowLeft,
  IconBrandGoogle,
  IconEye,
  IconEyeOff,
  IconShieldCheck,
  IconX,
} from '@tabler/icons-react';
import { AnimatePresence, motion } from 'motion/react';
import { apiFetch, ApiError } from '../lib/api';
import { auth, googleAuthProvider, syncFirebaseUserProfile } from '../lib/firebase';
import {
  PAKISTAN_LOCATIONS,
  TRANSLATIONS,
  translateCity,
  type LanguageCode,
} from '../lib/pakistanData';
import { useModalDialog } from '../lib/useModalDialog';
import type { UserProfile } from '../types/marketplace';

interface AuthModalProps {
  open: boolean;
  lang: LanguageCode;
  adminClaimAvailable: boolean;
  onClose: () => void;
  onSuccess: (user: UserProfile | null) => Promise<void>;
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

type AuthTab = 'login' | 'signup' | 'otp' | 'reset' | 'admin';

export function AuthModal({ open, lang, adminClaimAvailable, onClose, onSuccess, onToast }: AuthModalProps) {
  const t = TRANSLATIONS[lang];
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [tab, setTab] = useState<AuthTab>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('Faisalabad');
  const [area, setArea] = useState('');
  const [accountType, setAccountType] = useState<'student' | 'teacher'>('student');

  const [captcha, setCaptcha] = useState<{ prompt: string; token: string } | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState('');

  // OTP state: strictly NO OTP code stored or displayed anywhere
  const [otpIdentifier, setOtpIdentifier] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [cooldown, setCooldown] = useState(0);

  // Password reset
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetSent, setResetSent] = useState(false);

  // Admin setup / claim
  const [bootPasscode, setBootPasscode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useModalDialog(open, dialogRef, onClose);

  // Reset form, tab, errors, and password visibility whenever modal closes or reopens
  useEffect(() => {
    if (!open) {
      setTab('login');
      setIdentifier('');
      setPassword('');
      setShowPassword(false);
      setName('');
      setCity('Faisalabad');
      setArea('');
      setAccountType('student');
      setCaptcha(null);
      setCaptchaAnswer('');
      setOtpIdentifier('');
      setOtpInput('');
      setResetToken('');
      setNewPassword('');
      setResetSent(false);
      setBootPasscode('');
      setError(null);
      setSubmitting(false);
      setGoogleLoading(false);
    }
  }, [open]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (!open) return null;

  const allCities = PAKISTAN_LOCATIONS.flatMap((p) => p.cities);
  const suggestedAreas = allCities.find((c) => c.city === city)?.areas ?? [];

  const handleGoogleSignIn = async () => {
    if (googleLoading || submitting) return;
    setError(null);
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      const res = await apiFetch<{ user: UserProfile }>('/api/auth/firebase', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      });

      void syncFirebaseUserProfile({
        name: res.user.name,
        email: res.user.email || cred.user.email || '',
        city: res.user.city,
        area: res.user.area,
        institution: res.user.institution,
      });

      await onSuccess(res.user);
      onToast(`Welcome, ${res.user.name}!`, 'success');
      onClose();
    } catch (err: any) {
      const code = err?.code as string | undefined;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError(t.googlePopupClosed);
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(t.googleSignInFailed);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier,
          password,
          captchaToken: captcha?.token,
          captchaAnswer: captcha ? captchaAnswer : undefined,
        }),
      });
      await onSuccess(res.user);
      onToast(`Welcome back, ${res.user.name}!`, 'success');
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.captchaRequired && err.captcha) {
          setCaptcha(err.captcha);
          setCaptchaAnswer('');
        }
      } else {
        setError(t.signInFailed);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{
        user?: UserProfile;
        message: string;
        resendAvailableInSec: number;
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, identifier, password, city, area, accountType }),
      });
      setOtpIdentifier(identifier);
      setCooldown(res.resendAvailableInSec || 60);
      if (res.user) {
        await onSuccess(res.user);
      }
      onToast(res.message, 'success');
      setTab('otp');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.createAccountFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile | null }>('/api/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ identifier: otpIdentifier, purpose: 'signup', code: otpInput }),
      });
      setOtpInput('');
      await onSuccess(res.user);
      onToast('Verification complete! Your account is active.', 'success');
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.verificationFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || !otpIdentifier) return;
    setError(null);
    try {
      const res = await apiFetch<{ message: string; resendAvailableInSec: number }>('/api/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ identifier: otpIdentifier, purpose: 'signup' }),
      });
      setCooldown(res.resendAvailableInSec || 60);
      onToast(res.message, 'success');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.resendFailed);
    }
  };

  const handleResetRequest = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/password-reset/request', {
        method: 'POST',
        body: JSON.stringify({ identifier }),
      });
      setResetSent(true);
      onToast(res.message, 'success');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.resetReqFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetConfirm = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/password-reset/confirm', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken, newPassword }),
      });
      onToast(res.message, 'success');
      setTab('login');
      setResetSent(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.resetConfirmFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminClaim = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/auth/admin-claim', {
        method: 'POST',
        body: JSON.stringify({ name, email: identifier, password, bootPasscode }),
      });
      await onSuccess(res.user);
      onToast('Platform administrator account activated.', 'success');
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.adminSetupFailed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        key="auth-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A2B3C]/40 backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <motion.div
          ref={dialogRef}
          key="auth-dialog"
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.96, opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label={t.accountModalTitle}
          tabIndex={-1}
          className="glass-panel-strong w-full max-w-md rounded-2xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto focus:outline-none"
        >
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-xl font-bold text-[#1A2B3C]">{t.accountModalTitle}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeAuthModalAria}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF0F5] text-[#4B6075] hover:bg-[#DCE5EE] hover:text-[#1A2B3C]"
            >
              <IconX className="h-4 w-4" stroke={1.75} />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#F4F6F8] border border-[#D9E2EC] p-1 mb-5">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setShowPassword(false);
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                tab === 'login' ? 'bg-[#2B5B84] text-white' : 'text-[#4B6075] hover:text-[#1A2B3C]'
              }`}
            >
              {t.signIn}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setShowPassword(false);
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                tab === 'signup' ? 'bg-[#2B5B84] text-white' : 'text-[#4B6075] hover:text-[#1A2B3C]'
              }`}
            >
              {t.createAccountTab}
            </button>
            {adminClaimAvailable && (
              <button
                type="button"
                onClick={() => {
                  setTab('admin');
                  setShowPassword(false);
                  setError(null);
                }}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  tab === 'admin' ? 'bg-[#2B5B84] text-white' : 'text-[#2B5B84] hover:text-[#1A2B3C]'
                }`}
              >
                {t.adminSetup}
              </button>
            )}
          </div>

          {error && (
            <div
              role="alert"
              dir="auto"
              className="mb-4 flex items-start gap-2 rounded-xl border border-[#E5C1C3] bg-[#FAEDED] px-3.5 py-2.5 text-xs text-[#9B3439]"
            >
              <IconAlertCircle className="h-4 w-4 shrink-0 text-[#B34248] mt-0.5" stroke={1.75} />
              <span>{error}</span>
            </div>
          )}

          {(tab === 'login' || tab === 'signup') && (
            <div className="mb-5">
              <button
                type="button"
                disabled={googleLoading || submitting}
                onClick={handleGoogleSignIn}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-[#CBD6E2] bg-[#F8FAFC] py-2.5 px-4 text-sm font-semibold text-[#1A2B3C] hover:bg-[#EAF0F5] transition-colors disabled:opacity-50 min-h-[44px]"
              >
                <IconBrandGoogle className="h-4 w-4 text-[#2B5B84]" stroke={1.75} />
                <span>{googleLoading ? t.connectingGoogle : t.continueGoogle}</span>
              </button>
              <div className="relative my-4 flex items-center">
                <div className="flex-grow border-t border-[#D9E2EC]" />
                <span className="mx-3 font-mono text-[11px] uppercase tracking-wider text-[#6B7E91]">
                  {t.orUseEmailPhone}
                </span>
                <div className="flex-grow border-t border-[#D9E2EC]" />
              </div>
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-id" className="block text-xs font-medium text-[#4B6075] mb-1">
                  {t.emailOrMobileLabel}
                </label>
                <input
                  id="login-id"
                  type="text"
                  dir="ltr"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="student@gcuf.edu.pk / 03001234567"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="login-pw" className="block text-xs font-medium text-[#4B6075] mb-1">
                  {t.passwordLabel}
                </label>
                <div className="relative">
                  <input
                    id="login-pw"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="glass-input w-full rounded-xl py-2.5 ps-3.5 pe-11 text-sm min-h-[44px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? t.hidePassword : t.showPassword}
                    aria-pressed={showPassword}
                    className="absolute end-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[#4B6075] hover:bg-[#EAF0F5] hover:text-[#1A2B3C]"
                  >
                    {showPassword ? (
                      <IconEyeOff className="h-4 w-4" stroke={1.75} aria-hidden="true" />
                    ) : (
                      <IconEye className="h-4 w-4" stroke={1.75} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {captcha && (
                <div className="rounded-xl border border-[#E4D1AE] bg-[#FAF3E6] p-3 space-y-2">
                  <label htmlFor="login-captcha" className="block text-xs font-semibold text-[#8F601A]">
                    {t.securityCheckPrefix} <span dir="ltr">{captcha.prompt}</span>
                  </label>
                  <input
                    id="login-captcha"
                    type="text"
                    required
                    value={captchaAnswer}
                    onChange={(e) => setCaptchaAnswer(e.target.value)}
                    placeholder={t.enterAnswerPlaceholder}
                    className="glass-input w-full rounded-lg px-3 py-2 text-sm min-h-[40px]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || googleLoading}
                className="w-full rounded-xl bg-[#2B5B84] py-3 text-sm font-semibold text-white hover:bg-[#204668] disabled:opacity-50 min-h-[44px]"
              >
                {submitting ? t.signingIn : t.signIn}
              </button>

              <button
                type="button"
                onClick={() => {
                  setTab('reset');
                  setShowPassword(false);
                  setError(null);
                }}
                className="w-full text-center text-xs font-medium text-[#2B5B84] hover:text-[#1A2B3C]"
              >
                {t.forgotPassword}
              </button>
            </form>
          )}

          {tab === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2">
                {(['student', 'teacher'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={accountType === r}
                    onClick={() => setAccountType(r)}
                    className={`rounded-xl border py-2 text-xs font-semibold ${
                      accountType === r
                        ? 'bg-[#E4EDF5] border-[#2B5B84] text-[#1A2B3C]'
                        : 'bg-[#F4F6F8] border-[#D9E2EC] text-[#4B6075]'
                    }`}
                  >
                    {r === 'student' ? t.studentWord : t.teacherWord}
                  </button>
                ))}
              </div>
              <div>
                <label htmlFor="signup-name" className="block text-xs font-medium text-[#4B6075] mb-1">
                  {t.fullNameLabel}
                </label>
                <input
                  id="signup-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.fullNamePlaceholder}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label htmlFor="signup-id" className="block text-xs font-medium text-[#4B6075] mb-1">
                  {t.emailOrPakPhoneLabel}
                </label>
                <input
                  id="signup-id"
                  type="text"
                  dir="ltr"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@gcuf.edu.pk / 03001234567"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label htmlFor="signup-pw" className="block text-xs font-medium text-[#4B6075] mb-1">
                  {t.passwordReqLabel}
                </label>
                <div className="relative">
                  <input
                    id="signup-pw"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="glass-input w-full rounded-xl py-2.5 ps-3.5 pe-11 text-sm min-h-[42px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? t.hidePassword : t.showPassword}
                    aria-pressed={showPassword}
                    className="absolute end-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[#4B6075] hover:bg-[#EAF0F5] hover:text-[#1A2B3C]"
                  >
                    {showPassword ? (
                      <IconEyeOff className="h-4 w-4" stroke={1.75} aria-hidden="true" />
                    ) : (
                      <IconEye className="h-4 w-4" stroke={1.75} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="signup-city" className="block text-xs font-medium text-[#4B6075] mb-1">
                    {t.cityLabel}
                  </label>
                  <select
                    id="signup-city"
                    aria-label={t.cityLabel}
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      setArea('');
                    }}
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[42px]"
                  >
                    {allCities.map((c) => (
                      <option key={c.city} value={c.city}>
                        {translateCity(c.city, lang)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="signup-area" className="block text-xs font-medium text-[#4B6075] mb-1">
                    {t.areaColonySimple}
                  </label>
                  <input
                    id="signup-area"
                    type="text"
                    list="signup-area-suggestions"
                    required
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder={suggestedAreas[0] || t.areaPlaceholder}
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[42px]"
                  />
                  <datalist id="signup-area-suggestions">
                    {suggestedAreas.map((a) => (
                      <option key={a} value={a} />
                    ))}
                  </datalist>
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting || googleLoading}
                className="w-full rounded-xl bg-[#2B5B84] py-3 text-sm font-semibold text-white hover:bg-[#204668] disabled:opacity-50 min-h-[44px]"
              >
                {submitting ? t.creatingAccount : t.createFreeAccountBtn}
              </button>
            </form>
          )}

          {tab === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="rounded-xl border border-[#BFD2E4] bg-[#EAF0F5] p-3.5">
                <p className="text-sm font-medium text-[#1A2B3C]">{t.otpSentBannerTitle}</p>
                <p className="mt-1 text-xs text-[#4B6075]">{t.otpSentBannerSub}</p>
              </div>
              <div>
                <label htmlFor="otp-code-input" className="block text-xs font-medium text-[#4B6075] mb-1">
                  {t.sixDigitCodeLabel}
                </label>
                <input
                  id="otp-code-input"
                  type="text"
                  dir="ltr"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••••"
                  className="glass-input w-full rounded-xl px-4 py-3 text-center font-mono text-xl tracking-[0.4em] min-h-[48px]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting || otpInput.length !== 6}
                className="w-full rounded-xl bg-[#2B5B84] py-3 text-sm font-semibold text-white disabled:opacity-50 min-h-[44px]"
              >
                {submitting ? t.verifying : t.verifyCodeBtn}
              </button>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  disabled={cooldown > 0}
                  onClick={handleResendOtp}
                  className="font-medium text-[#2B5B84] disabled:text-[#6B7E91]"
                >
                  {cooldown > 0 ? `${t.resendCodeIn} ${cooldown}s` : t.resendCode}
                </button>
                <button type="button" onClick={onClose} className="text-[#4B6075] hover:text-[#1A2B3C]">
                  {t.verifyLaterProfile}
                </button>
              </div>
            </form>
          )}

          {tab === 'reset' && (
            <div className="space-y-4">
              {!resetSent ? (
                <form onSubmit={handleResetRequest} className="space-y-3.5">
                  <div>
                    <label htmlFor="reset-id" className="block text-xs font-medium text-[#4B6075] mb-1">
                      {t.accountEmailOrPhone}
                    </label>
                    <input
                      id="reset-id"
                      type="text"
                      dir="ltr"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-[#2B5B84] py-2.5 text-sm font-semibold text-white min-h-[42px]"
                  >
                    {t.sendResetInstruction}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetConfirm} className="space-y-3.5">
                  <p className="text-xs text-[#4B6075]">{t.resetTokenPrompt}</p>
                  <div>
                    <label htmlFor="reset-token" className="block text-xs font-medium text-[#4B6075] mb-1">
                      {t.resetTokenPlaceholder}
                    </label>
                    <input
                      id="reset-token"
                      type="text"
                      dir="ltr"
                      required
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder={t.resetTokenPlaceholder}
                      className="glass-input w-full rounded-xl px-3.5 py-2 text-sm font-mono min-h-[40px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="reset-new-pw" className="block text-xs font-medium text-[#4B6075] mb-1">
                      {t.newPasswordPlaceholder}
                    </label>
                    <div className="relative">
                      <input
                        id="reset-new-pw"
                        type={showPassword ? 'text' : 'password'}
                        dir="ltr"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder={t.newPasswordPlaceholder}
                        className="glass-input w-full rounded-xl py-2 ps-3.5 pe-11 text-sm min-h-[40px]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? t.hidePassword : t.showPassword}
                        aria-pressed={showPassword}
                        className="absolute end-1.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-[#4B6075] hover:bg-[#EAF0F5] hover:text-[#1A2B3C]"
                      >
                        {showPassword ? (
                          <IconEyeOff className="h-4 w-4" stroke={1.75} aria-hidden="true" />
                        ) : (
                          <IconEye className="h-4 w-4" stroke={1.75} aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-[#2B5B84] py-2.5 text-sm font-semibold text-white min-h-[42px]"
                  >
                    {t.updatePassword}
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setResetSent(false);
                  setShowPassword(false);
                  setError(null);
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium text-[#2B5B84] hover:text-[#1A2B3C]"
              >
                <IconArrowLeft className={`h-3.5 w-3.5 ${lang === 'ur' ? 'rotate-180' : ''}`} stroke={1.75} />
                <span>{t.backToSignIn}</span>
              </button>
            </div>
          )}

          {tab === 'admin' && (
            <form onSubmit={handleAdminClaim} className="space-y-3.5">
              <div className="rounded-xl border border-[#BFD2E4] bg-[#E4EDF5] p-3 flex items-start gap-2.5">
                <IconShieldCheck className="h-4 w-4 text-[#2B5B84] shrink-0 mt-0.5" stroke={1.75} />
                <p className="text-xs text-[#4B6075]">{t.adminClaimNote}</p>
              </div>
              <div>
                <label htmlFor="admin-name" className="block text-xs font-medium text-[#4B6075] mb-1">
                  {t.adminNamePlaceholder}
                </label>
                <input
                  id="admin-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.adminNamePlaceholder}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label htmlFor="admin-email" className="block text-xs font-medium text-[#4B6075] mb-1">
                  {t.emailOrMobileLabel}
                </label>
                <input
                  id="admin-email"
                  type="email"
                  dir="ltr"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin@nevxstore.pk"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label htmlFor="admin-pw" className="block text-xs font-medium text-[#4B6075] mb-1">
                  {t.adminPasswordPlaceholder}
                </label>
                <input
                  id="admin-pw"
                  type="password"
                  dir="ltr"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.adminPasswordPlaceholder}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label htmlFor="admin-passcode" className="block text-xs font-medium text-[#4B6075] mb-1">
                  {t.setupPasscodePlaceholder}
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  dir="ltr"
                  value={bootPasscode}
                  onChange={(e) => setBootPasscode(e.target.value)}
                  placeholder={t.setupPasscodePlaceholder}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#2B5B84] py-3 text-sm font-semibold text-white hover:bg-[#204668] min-h-[44px]"
              >
                {submitting ? t.claiming : t.activateAdmin}
              </button>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
