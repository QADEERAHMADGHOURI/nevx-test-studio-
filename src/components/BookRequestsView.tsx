import { useEffect, useState, type FormEvent } from 'react';
import {
  IconAlertCircle,
  IconClipboardList,
  IconMessageCircle,
  IconPlus,
  IconRefresh,
  IconShieldCheck,
} from '@tabler/icons-react';
import { motion } from 'motion/react';
import { apiFetch, ApiError } from '../lib/api';
import {
  BOOK_CONDITIONS,
  PAKISTAN_LOCATIONS,
  TRANSLATIONS,
  translateApiError,
  translateCity,
  translateCondition,
  translateRequestStatus,
  type LanguageCode,
} from '../lib/pakistanData';
import type { BookRequest, CampusGroup, UserProfile } from '../types/marketplace';

interface BookRequestsViewProps {
  lang: LanguageCode;
  user: UserProfile | null;
  requests: BookRequest[];
  groups: CampusGroup[];
  loading?: boolean;
  error?: string | null;
  initialOpenForm?: boolean;
  onRefresh: () => Promise<void>;
  onOpenAuth: () => void;
  onStartChat: (userId: string, userName: string, requestId: string) => void;
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

export function BookRequestsView({
  lang,
  user,
  requests,
  groups,
  loading = false,
  error = null,
  initialOpenForm = false,
  onRefresh,
  onOpenAuth,
  onStartChat,
  onToast,
}: BookRequestsViewProps) {
  const t = TRANSLATIONS[lang];
  const [showForm, setShowForm] = useState(Boolean(initialOpenForm && user));
  const [bookName, setBookName] = useState('');
  const [subject, setSubject] = useState('');
  const [courseInfo, setCourseInfo] = useState('');
  const [preferredCondition, setPreferredCondition] = useState<string>('Good');
  const [budgetPkr, setBudgetPkr] = useState('1200');
  const [city, setCity] = useState(user?.city || 'Faisalabad');
  const [campusGroupId, setCampusGroupId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialOpenForm && user) {
      setShowForm(true);
    }
  }, [initialOpenForm, user]);

  const allCities = PAKISTAN_LOCATIONS.flatMap((p) => p.cities.map((c) => c.city));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    try {
      await apiFetch('/api/requests', {
        method: 'POST',
        body: JSON.stringify({
          bookName,
          subject,
          courseInfo,
          preferredCondition,
          budgetPkr: Number(budgetPkr) || 0,
          city,
          campusGroupId: campusGroupId || null,
        }),
      });
      onToast('Book request posted! Sellers and donors can now reply.', 'success');
      setBookName('');
      setSubject('');
      setCourseInfo('');
      setShowForm(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : t.unableLoadRequests, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, status: 'Open' | 'Found' | 'Closed') => {
    try {
      await apiFetch(`/api/requests/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      onToast(`Request marked ${status}.`, 'success');
      await onRefresh();
    } catch (err) {
      onToast(err instanceof ApiError ? err.message : 'Unable to update request.', 'error');
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-6xl px-4 py-8 pb-24 sm:px-6 space-y-6"
    >
      <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A2B3C]">{t.requestsTitle}</h1>
          <p className="mt-1 text-sm text-[#4B6075]">{t.requestsSub}</p>
        </div>
        <button
          type="button"
          onClick={() => (user ? setShowForm((v) => !v) : onOpenAuth())}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2B5B84] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#204668] min-h-[44px] whitespace-nowrap shrink-0"
        >
          <IconPlus className="h-4 w-4" stroke={2} />
          <span>{t.postBookRequest}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#1A2B3C]">{t.requestABookTitle}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="req-book-name" className="block text-xs font-medium text-[#4B6075] mb-1">
                {t.bookNameLabel}
              </label>
              <input
                id="req-book-name"
                type="text"
                required
                value={bookName}
                onChange={(e) => setBookName(e.target.value)}
                placeholder={t.bookNamePlaceholder}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
            </div>
            <div>
              <label htmlFor="req-subject" className="block text-xs font-medium text-[#4B6075] mb-1">
                {t.subjectLabel}
              </label>
              <input
                id="req-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={t.subjectPlaceholder}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
            </div>
            <div>
              <label htmlFor="req-course-info" className="block text-xs font-medium text-[#4B6075] mb-1">
                {t.courseInfoLabel}
              </label>
              <input
                id="req-course-info"
                type="text"
                required
                value={courseInfo}
                onChange={(e) => setCourseInfo(e.target.value)}
                placeholder={t.courseInfoPlaceholder}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
            </div>
            <div>
              <label htmlFor="req-condition" className="block text-xs font-medium text-[#4B6075] mb-1">
                {t.preferredConditionLabel}
              </label>
              <select
                id="req-condition"
                value={preferredCondition}
                onChange={(e) => setPreferredCondition(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              >
                {BOOK_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {translateCondition(c, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="req-budget-input" className="block text-xs font-medium text-[#4B6075] mb-1">
                {t.budgetLabel}
              </label>
              <input
                id="req-budget-input"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                dir="ltr"
                value={budgetPkr}
                onKeyDown={(e) => {
                  if (['-', 'e', 'E', '+'].includes(e.key)) e.preventDefault();
                }}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === '') {
                    setBudgetPkr('');
                    return;
                  }
                  const n = Number(raw);
                  if (Number.isFinite(n)) setBudgetPkr(String(Math.max(0, Math.floor(n))));
                }}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono min-h-[42px]"
              />
            </div>
            <div>
              <label htmlFor="req-city" className="block text-xs font-medium text-[#4B6075] mb-1">
                {t.cityLabel}
              </label>
              <select
                id="req-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              >
                {allCities.map((c) => (
                  <option key={c} value={c}>
                    {translateCity(c, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="req-campus-group" className="block text-xs font-medium text-[#4B6075] mb-1">
              {t.optionalCampusGroupLabel}
            </label>
            <select
              id="req-campus-group"
              value={campusGroupId}
              onChange={(e) => setCampusGroupId(e.target.value)}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
            >
              <option value="">
                {t.allStudentsInPrefix} {translateCity(city, lang)}
              </option>
              {groups
                .filter((g) => g.approvalStatus === 'approved')
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-[#CBD6E2] px-4 py-2 text-xs font-semibold text-[#4B6075] hover:bg-[#EAF0F5]"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#2B5B84] px-5 py-2 text-xs font-semibold text-white hover:bg-[#204668] disabled:opacity-50"
            >
              {submitting ? t.posting : t.postRequestBtn}
            </button>
          </div>
        </form>
      )}

      {error && requests.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center space-y-4">
          <div className="flex items-center justify-center gap-2 text-sm text-[#9B3439]">
            <IconAlertCircle className="h-5 w-5 shrink-0" stroke={1.75} />
            <span>{translateApiError(error, lang)}</span>
          </div>
          <button
            type="button"
            onClick={() => void onRefresh()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2B5B84] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#204668]"
          >
            <IconRefresh className="h-4 w-4" stroke={1.75} />
            <span>{t.tryAgain}</span>
          </button>
        </div>
      ) : loading && requests.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="glass-panel rounded-2xl p-5 h-36 animate-pulse" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center">
          <IconClipboardList className="mx-auto h-10 w-10 text-[#2B5B84] mb-3" stroke={1.75} />
          <p className="text-sm text-[#4B6075]">{t.noRequestsYet}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {requests.map((req) => {
            const isMine = user?.id === req.requester_id;
            return (
              <div key={req.id} className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs font-medium text-[#2B5B84]">
                        <span dir="auto">{req.subject}</span> · <span dir="auto">{req.course_info}</span>
                      </p>
                      <h3 dir="auto" className="mt-1 font-display text-lg font-semibold text-[#1A2B3C]">
                        {req.book_name}
                      </h3>
                    </div>
                    <span
                      className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold ${
                        req.status === 'Open'
                          ? 'bg-[#E6F2EC] text-[#255B41] border border-[#B5D3C4]'
                          : req.status === 'Found'
                            ? 'bg-[#E4EDF5] text-[#2B5B84] border border-[#BFD2E4]'
                            : 'bg-[#F4F6F8] text-[#4B6075] border border-[#D9E2EC]'
                      }`}
                    >
                      {translateRequestStatus(req.status, lang)}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-[#4B6075]">
                    {t.preferredPrefix} {translateCondition(req.preferred_condition, lang)} · {t.cityPrefix}{' '}
                    {translateCity(req.city, lang)}
                    {req.group_name ? (
                      <>
                        {' '}
                        · <span dir="auto">{req.group_name}</span>
                      </>
                    ) : null}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D9E2EC] pt-3">
                  <div className="text-xs text-[#4B6075] flex items-center gap-1.5">
                    {req.verified_student ? <IconShieldCheck className="h-3.5 w-3.5 text-[#2B5B84]" stroke={1.75} /> : null}
                    <span dir="auto">{req.requester_name}</span>
                    <span>·</span>
                    <span dir="ltr" className="font-mono font-semibold text-[#8F601A]">
                      {req.budget_pkr > 0 ? `${t.budgetPrefix} ${req.budget_pkr}` : t.seekingDonation}
                    </span>
                  </div>

                  {isMine ? (
                    <div className="flex gap-1.5">
                      {(['Open', 'Found', 'Closed'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStatusChange(req.id, st)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                            req.status === st
                              ? 'bg-[#2B5B84] text-white'
                              : 'bg-[#F4F6F8] border border-[#D9E2EC] text-[#4B6075] hover:text-[#1A2B3C]'
                          }`}
                        >
                          {translateRequestStatus(st, lang)}
                        </button>
                      ))}
                    </div>
                  ) : (
                    req.status === 'Open' && (
                      <button
                        type="button"
                        onClick={() =>
                          user
                            ? onStartChat(req.requester_id, req.requester_name || 'Student', req.id)
                            : onOpenAuth()
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2B5B84] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#204668]"
                      >
                        <IconMessageCircle className="h-3.5 w-3.5" stroke={1.75} />
                        <span>{t.offerBook}</span>
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
