import { useState, type FormEvent } from 'react';
import { IconClipboardList, IconMessageCircle, IconPlus, IconShieldCheck } from '@tabler/icons-react';
import { motion } from 'motion/react';
import { apiFetch, ApiError } from '../lib/api';
import { BOOK_CONDITIONS, PAKISTAN_LOCATIONS } from '../lib/pakistanData';
import type { BookRequest, CampusGroup, UserProfile } from '../types/marketplace';

interface BookRequestsViewProps {
  user: UserProfile | null;
  requests: BookRequest[];
  groups: CampusGroup[];
  onRefresh: () => Promise<void>;
  onOpenAuth: () => void;
  onStartChat: (userId: string, userName: string, requestId: string) => void;
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

export function BookRequestsView({
  user,
  requests,
  groups,
  onRefresh,
  onOpenAuth,
  onStartChat,
  onToast,
}: BookRequestsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [bookName, setBookName] = useState('');
  const [subject, setSubject] = useState('');
  const [courseInfo, setCourseInfo] = useState('');
  const [preferredCondition, setPreferredCondition] = useState<string>('Good');
  const [budgetPkr, setBudgetPkr] = useState('1200');
  const [city, setCity] = useState(user?.city || 'Faisalabad');
  const [campusGroupId, setCampusGroupId] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
      onToast(err instanceof ApiError ? err.message : 'Unable to post book request.', 'error');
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A2B3C]">Student Book Requests</h1>
          <p className="mt-1 text-sm text-[#4B6075]">
            Need a specific edition or semester textbook? Post your request and let campus seniors respond safely.
          </p>
        </div>
        <button
          type="button"
          onClick={() => (user ? setShowForm((v) => !v) : onOpenAuth())}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2B5B84] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#204668] min-h-[44px] whitespace-nowrap shrink-0"
        >
          <IconPlus className="h-4 w-4" stroke={2} />
          <span>Post Book Request</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#1A2B3C]">Request a Book</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#4B6075] mb-1">Book Name *</label>
              <input
                type="text"
                required
                value={bookName}
                onChange={(e) => setBookName(e.target.value)}
                placeholder="e.g. Data Structures for BSCS Semester 3"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B6075] mb-1">Subject *</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Computer Science"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B6075] mb-1">Course / Class / Semester *</label>
              <input
                type="text"
                required
                value={courseInfo}
                onChange={(e) => setCourseInfo(e.target.value)}
                placeholder="e.g. BSCS Semester 3 or FSc Part 2"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B6075] mb-1">Preferred Condition</label>
              <select
                value={preferredCondition}
                onChange={(e) => setPreferredCondition(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              >
                {BOOK_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B6075] mb-1">Budget (PKR, 0 for free/donation)</label>
              <input
                type="number"
                min={0}
                value={budgetPkr}
                onChange={(e) => setBudgetPkr(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B6075] mb-1">City</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
              >
                {allCities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4B6075] mb-1">Optional Campus Group</label>
            <select
              value={campusGroupId}
              onChange={(e) => setCampusGroupId(e.target.value)}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[42px]"
            >
              <option value="">All Students in {city}</option>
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
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#2B5B84] px-5 py-2 text-xs font-semibold text-white hover:bg-[#204668] disabled:opacity-50"
            >
              {submitting ? 'Posting...' : 'Post Request'}
            </button>
          </div>
        </form>
      )}

      {requests.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center">
          <IconClipboardList className="mx-auto h-10 w-10 text-[#2B5B84] mb-3" stroke={1.75} />
          <p className="text-sm text-[#4B6075]">No book requests posted yet.</p>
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
                        {req.subject} · {req.course_info}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-semibold text-[#1A2B3C]">{req.book_name}</h3>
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
                      {req.status}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-[#4B6075]">
                    Preferred: {req.preferred_condition} · City: {req.city}
                    {req.group_name ? ` · ${req.group_name}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D9E2EC] pt-3">
                  <div className="text-xs text-[#4B6075] flex items-center gap-1.5">
                    {req.verified_student ? <IconShieldCheck className="h-3.5 w-3.5 text-[#2B5B84]" stroke={1.75} /> : null}
                    <span>{req.requester_name}</span>
                    <span>·</span>
                    <span className="font-mono font-semibold text-[#8F601A]">
                      {req.budget_pkr > 0 ? `Budget PKR ${req.budget_pkr}` : 'Seeking Donation'}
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
                          {st}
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
                        <span>Offer Book</span>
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
