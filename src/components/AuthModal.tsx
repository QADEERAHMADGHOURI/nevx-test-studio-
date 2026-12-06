import { useEffect, useState, type FormEvent } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { IconAlertCircle, IconBrandGoogle, IconShieldCheck, IconX } from '@tabler/icons-react';
import { AnimatePresence, motion } from 'motion/react';
import { apiFetch, ApiError } from '../lib/api';
import { auth, googleAuthProvider, syncFirebaseUserProfile } from '../lib/firebase';
import { PAKISTAN_LOCATIONS } from '../lib/pakistanData';
import type { UserProfile } from '../types/marketplace';

interface AuthModalProps {
  open: boolean;
  adminClaimAvailable: boolean;
  onClose: () => void;
  onSuccess: (user: UserProfile | null) => Promise<void>;
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

type AuthTab = 'login' | 'signup' | 'otp' | 'reset' | 'admin';

export function AuthModal({ open, adminClaimAvailable, onClose, onSuccess, onToast }: AuthModalProps) {
  const [tab, setTab] = useState<AuthTab>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('Faisalabad');
  const [area, setArea] = useState('Peoples Colony');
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

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!open) return null;

  const allCities = PAKISTAN_LOCATIONS.flatMap((p) => p.cities.map((c) => c.city));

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
        setError('Google sign-in popup was closed before completing.');
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to complete Google sign-in right now.');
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
        setError('Unable to sign in right now.');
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
      setError(err instanceof ApiError ? err.message : 'Unable to create account.');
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
      setError(err instanceof ApiError ? err.message : 'Verification failed.');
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
      setError(err instanceof ApiError ? err.message : 'Unable to resend code.');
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
      setError(err instanceof ApiError ? err.message : 'Unable to request reset.');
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
      setError(err instanceof ApiError ? err.message : 'Unable to reset password.');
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
      setError(err instanceof ApiError ? err.message : 'Admin setup failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A2B3C]/40 backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.96, opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="Nevx Store Authentication"
          className="glass-panel-strong w-full max-w-md rounded-2xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-xl font-bold text-[#1A2B3C]">Nevx Store Account</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close authentication modal"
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
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                tab === 'login' ? 'bg-[#2B5B84] text-white' : 'text-[#4B6075] hover:text-[#1A2B3C]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                tab === 'signup' ? 'bg-[#2B5B84] text-white' : 'text-[#4B6075] hover:text-[#1A2B3C]'
              }`}
            >
              Create Account
            </button>
            {adminClaimAvailable && (
              <button
                type="button"
                onClick={() => {
                  setTab('admin');
                  setError(null);
                }}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  tab === 'admin' ? 'bg-[#2B5B84] text-white' : 'text-[#2B5B84] hover:text-[#1A2B3C]'
                }`}
              >
                Admin Setup
              </button>
            )}
          </div>

          {error && (
            <div
              role="alert"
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
                <span>{googleLoading ? 'Connecting Google...' : 'Continue with Google'}</span>
              </button>
              <div className="relative my-4 flex items-center">
                <div className="flex-grow border-t border-[#D9E2EC]" />
                <span className="mx-3 font-mono text-[11px] uppercase tracking-wider text-[#6B7E91]">
                  or use email / phone
                </span>
                <div className="flex-grow border-t border-[#D9E2EC]" />
              </div>
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-id" className="block text-xs font-medium text-[#4B6075] mb-1">
                  Email or Mobile Number
                </label>
                <input
                  id="login-id"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="student@gcuf.edu.pk or 03001234567"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="login-pw" className="block text-xs font-medium text-[#4B6075] mb-1">
                  Password
                </label>
                <input
                  id="login-pw"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>

              {captcha && (
                <div className="rounded-xl border border-[#E4D1AE] bg-[#FAF3E6] p-3 space-y-2">
                  <p className="text-xs font-semibold text-[#8F601A]">Security Check: {captcha.prompt}</p>
                  <input
                    type="text"
                    required
                    value={captchaAnswer}
                    onChange={(e) => setCaptchaAnswer(e.target.value)}
                    placeholder="Enter answer"
                    className="glass-input w-full rounded-lg px-3 py-2 text-sm min-h-[40px]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || googleLoading}
                className="w-full rounded-xl bg-[#2B5B84] py-3 text-sm font-semibold text-white hover:bg-[#204668] disabled:opacity-50 min-h-[44px]"
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setTab('reset');
                  setError(null);
                }}
                className="w-full text-center text-xs font-medium text-[#2B5B84] hover:text-[#1A2B3C]"
              >
                Forgot password?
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
                    onClick={() => setAccountType(r)}
                    className={`rounded-xl border py-2 text-xs font-semibold capitalize ${
                      accountType === r
                        ? 'bg-[#E4EDF5] border-[#2B5B84] text-[#1A2B3C]'
                        : 'bg-[#F4F6F8] border-[#D9E2EC] text-[#4B6075]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B6075] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ayesha Khan"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B6075] mb-1">
                  Email (prefer .edu.pk) or Pakistani Mobile
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@gcuf.edu.pk or 03001234567"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B6075] mb-1">
                  Password (8+ chars, letters & numbers)
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#4B6075] mb-1">City</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[42px]"
                  >
                    {allCities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B6075] mb-1">Area / Colony</label>
                  <input
                    type="text"
                    required
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm min-h-[42px]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting || googleLoading}
                className="w-full rounded-xl bg-[#2B5B84] py-3 text-sm font-semibold text-white hover:bg-[#204668] disabled:opacity-50 min-h-[44px]"
              >
                {submitting ? 'Creating Account...' : 'Create Free Account'}
              </button>
            </form>
          )}

          {tab === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="rounded-xl border border-[#BFD2E4] bg-[#EAF0F5] p-3.5">
                <p className="text-sm font-medium text-[#1A2B3C]">Enter the 6-digit code sent to your phone/email.</p>
                <p className="mt-1 text-xs text-[#4B6075]">
                  Codes expire in 10 minutes (maximum 5 attempts). Never share your OTP with anyone.
                </p>
              </div>
              <div>
                <label htmlFor="otp-code-input" className="block text-xs font-medium text-[#4B6075] mb-1">
                  6-Digit Verification Code
                </label>
                <input
                  id="otp-code-input"
                  type="text"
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
                {submitting ? 'Verifying...' : 'Verify Code'}
              </button>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  disabled={cooldown > 0}
                  onClick={handleResendOtp}
                  className="font-medium text-[#2B5B84] disabled:text-[#6B7E91]"
                >
                  {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
                </button>
                <button type="button" onClick={onClose} className="text-[#4B6075] hover:text-[#1A2B3C]">
                  Verify later in Profile
                </button>
              </div>
            </form>
          )}

          {tab === 'reset' && (
            <div className="space-y-4">
              {!resetSent ? (
                <form onSubmit={handleResetRequest} className="space-y-3.5">
                  <label className="block text-xs font-medium text-[#4B6075]">
                    Account Email or Phone
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="glass-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-[#2B5B84] py-2.5 text-sm font-semibold text-white"
                  >
                    Send Reset Instruction
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetConfirm} className="space-y-3.5">
                  <p className="text-xs text-[#4B6075]">
                    Enter the one-time reset token from your email and choose a new password.
                  </p>
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Reset token"
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm font-mono min-h-[40px]"
                  />
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password"
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm min-h-[40px]"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-[#2B5B84] py-2.5 text-sm font-semibold text-white"
                  >
                    Update Password
                  </button>
                </form>
              )}
            </div>
          )}

          {tab === 'admin' && (
            <form onSubmit={handleAdminClaim} className="space-y-3.5">
              <div className="rounded-xl border border-[#BFD2E4] bg-[#E4EDF5] p-3 flex items-start gap-2.5">
                <IconShieldCheck className="h-4 w-4 text-[#2B5B84] shrink-0 mt-0.5" stroke={1.75} />
                <p className="text-xs text-[#4B6075]">
                  First-run Platform Admin setup. Once claimed, this setup route locks automatically.
                </p>
              </div>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Administrator Name"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
              <input
                type="email"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin@nevxstore.pk"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Strong Admin Password (8+ chars, number)"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
              <input
                type="password"
                value={bootPasscode}
                onChange={(e) => setBootPasscode(e.target.value)}
                placeholder="Setup Passcode (only if ADMIN_BOOT_PASSCODE is set)"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#2B5B84] py-3 text-sm font-semibold text-white hover:bg-[#204668] min-h-[44px]"
              >
                {submitting ? 'Claiming...' : 'Activate Platform Admin'}
              </button>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
