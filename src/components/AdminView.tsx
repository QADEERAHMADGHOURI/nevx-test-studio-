import { useEffect, useState } from 'react';
import { IconCheck, IconEye, IconShieldCheck, IconTrash, IconX } from '@tabler/icons-react';
import { motion } from 'motion/react';
import { apiFetch, ApiError } from '../lib/api';
import type { UserProfile } from '../types/marketplace';

interface AdminViewProps {
  user: UserProfile | null;
  onToast: (msg: string, tone?: 'success' | 'error') => void;
  onRefreshPublic: () => Promise<void>;
}

export function AdminView({ user, onToast, onRefreshPublic }: AdminViewProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'groups' | 'verifications' | 'reports' | 'users' | 'audit'>('groups');
  const [previewDocUrl, setPreviewDocUrl] = useState<string | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Admin overview unavailable.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadOverview();
    } else {
      setLoading(false);
    }
  }, [user?.id, user?.role]);

  if (!user || user.role !== 'admin') {
    return (
      <section className="mx-auto max-w-2xl px-4 py-12 pb-24 sm:px-6">
        <div className="glass-panel rounded-3xl p-8 text-center">
          <IconShieldCheck className="mx-auto h-10 w-10 text-[#B34248] mb-3" stroke={1.75} />
          <h1 className="font-display text-2xl font-bold text-[#1A2B3C]">Restricted Admin Area</h1>
          <p className="mt-2 text-sm text-[#4B6075]">
            Platform administrator sign-in is required to access moderation, ID verification, and audit logs.
          </p>
        </div>
      </section>
    );
  }

  const decideGroup = async (id: string, decision: 'approved' | 'rejected') => {
    await apiFetch(`/api/admin/groups/${id}`, { method: 'PATCH', body: JSON.stringify({ decision }) });
    onToast(`Campus Group ${decision}.`, 'success');
    await Promise.all([loadOverview(), onRefreshPublic()]);
  };

  const decideVerification = async (id: string, decision: 'approved' | 'rejected') => {
    await apiFetch(`/api/admin/verifications/${id}`, { method: 'PATCH', body: JSON.stringify({ decision }) });
    setPreviewDocUrl(null);
    onToast(`Verification ${decision} and ID document purged.`, 'success');
    await loadOverview();
  };

  const resolveReport = async (id: string, status: 'resolved' | 'dismissed', removeTarget = false) => {
    await apiFetch(`/api/admin/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, removeTarget }),
    });
    onToast(`Report ${status}.`, 'success');
    await Promise.all([loadOverview(), onRefreshPublic()]);
  };

  const toggleBan = async (id: string, ban: boolean) => {
    await apiFetch(`/api/admin/users/${id}/ban`, { method: 'PATCH', body: JSON.stringify({ ban }) });
    onToast(ban ? 'User banned.' : 'User unbanned.', 'success');
    await loadOverview();
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-7xl px-4 py-8 pb-24 sm:px-6 space-y-6"
    >
      <div className="glass-panel rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1A2B3C]">Nevx Store Admin Console</h1>
          <p className="mt-1 text-xs text-[#4B6075]">
            Approve Campus Groups, review encrypted Student/Teacher IDs, resolve reports, and inspect audit logs.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'groups', label: 'Campus Groups' },
            { id: 'verifications', label: 'ID Verifications' },
            { id: 'reports', label: 'Reports & Listings' },
            { id: 'users', label: 'Users' },
            { id: 'audit', label: 'Audit Logs' },
          ] as const
        ).map((tItem) => (
          <button
            key={tItem.id}
            type="button"
            onClick={() => setTab(tItem.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold min-h-[40px] ${
              tab === tItem.id
                ? 'bg-[#2B5B84] text-white'
                : 'bg-white border border-[#D9E2EC] text-[#4B6075] hover:text-[#1A2B3C] hover:bg-[#EAF0F5]'
            }`}
          >
            {tItem.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="glass-panel rounded-2xl p-8 text-sm text-[#4B6075]">Loading admin console...</div>
      ) : error ? (
        <div className="glass-panel rounded-2xl p-8 text-sm text-[#9B3439]">{error}</div>
      ) : (
        <>
          {tab === 'groups' && (
            <div className="space-y-3">
              {data?.pendingGroups?.map((g: any) => (
                <div key={g.id} className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-display text-base font-semibold text-[#1A2B3C]">{g.name}</p>
                    <p className="text-xs text-[#4B6075] mt-0.5">
                      {g.institution_name} · {g.city} · Creator: {g.creator_name} · Status:{' '}
                      <strong className="text-[#8F601A] uppercase">{g.approval_status}</strong>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {g.approval_status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => decideGroup(g.id, 'approved')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#2E6B4E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#255940]"
                      >
                        <IconCheck className="h-3.5 w-3.5" stroke={2} />
                        Approve
                      </button>
                    )}
                    {g.approval_status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => decideGroup(g.id, 'rejected')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#FAEDED] border border-[#E5C1C3] px-3 py-1.5 text-xs font-medium text-[#9B3439]"
                      >
                        <IconX className="h-3.5 w-3.5" stroke={2} />
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'verifications' && (
            <div className="space-y-4">
              {previewDocUrl && (
                <div className="glass-panel rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#8F601A]">Decrypted Private ID Preview</span>
                    <button type="button" onClick={() => setPreviewDocUrl(null)} className="text-xs text-[#4B6075] hover:text-[#1A2B3C]">
                      Close Preview
                    </button>
                  </div>
                  <img src={previewDocUrl} alt="Encrypted student ID preview" className="max-h-72 rounded-xl object-contain" />
                </div>
              )}
              {data?.verifications?.length === 0 ? (
                <div className="glass-panel rounded-2xl p-8 text-sm text-[#4B6075]">No verification submissions yet.</div>
              ) : (
                data?.verifications?.map((v: any) => (
                  <div key={v.id} className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#1A2B3C]">
                        {v.user_name} ({v.role_requested})
                      </p>
                      <p className="text-xs text-[#4B6075] mt-0.5">
                        {v.institution_name} · Status: <strong className="text-[#8F601A]">{v.status}</strong>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {Boolean(v.has_document) && (
                        <button
                          type="button"
                          onClick={() => setPreviewDocUrl(`/api/admin/verifications/${v.id}/document`)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#F4F6F8] border border-[#CBD6E2] px-3 py-1.5 text-xs font-medium text-[#1A2B3C] hover:bg-[#EAF0F5]"
                        >
                          <IconEye className="h-3.5 w-3.5 text-[#2B5B84]" stroke={1.75} />
                          View Decrypted ID
                        </button>
                      )}
                      {v.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => decideVerification(v.id, 'approved')}
                            className="rounded-lg bg-[#2E6B4E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#255940]"
                          >
                            Approve & Purge ID
                          </button>
                          <button
                            type="button"
                            onClick={() => decideVerification(v.id, 'rejected')}
                            className="rounded-lg bg-[#FAEDED] border border-[#E5C1C3] px-3 py-1.5 text-xs font-medium text-[#9B3439]"
                          >
                            Reject & Purge ID
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-3">
              {data?.reports?.length === 0 ? (
                <div className="glass-panel rounded-2xl p-8 text-sm text-[#4B6075]">No reports filed.</div>
              ) : (
                data?.reports?.map((r: any) => (
                  <div key={r.id} className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#1A2B3C]">
                        [{r.target_type}] {r.reason}
                      </p>
                      <p className="text-xs text-[#4B6075] mt-0.5">
                        Reported by {r.reporter_name} · {r.details || 'No extra details'} · Status: {r.status}
                      </p>
                    </div>
                    {r.status === 'open' && (
                      <div className="flex gap-2">
                        {r.target_type === 'listing' && (
                          <button
                            type="button"
                            onClick={() => resolveReport(r.id, 'resolved', true)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#B34248] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#99353B]"
                          >
                            <IconTrash className="h-3.5 w-3.5" stroke={1.75} />
                            Remove Listing
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => resolveReport(r.id, 'dismissed', false)}
                          className="rounded-lg bg-[#F4F6F8] border border-[#CBD6E2] px-3 py-1.5 text-xs font-medium text-[#4B6075] hover:text-[#1A2B3C]"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'users' && (
            <div className="glass-panel rounded-2xl p-5 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#D9E2EC] text-[#4B6075]">
                  <tr>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">City</th>
                    <th className="py-2 pr-4">Verified</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9E2EC]">
                  {data?.users?.map((u: any) => (
                    <tr key={u.id}>
                      <td className="py-2.5 pr-4 font-medium text-[#1A2B3C]">{u.name}</td>
                      <td className="py-2.5 pr-4 text-[#4B6075]">{u.role}</td>
                      <td className="py-2.5 pr-4 text-[#4B6075]">{u.city}</td>
                      <td className="py-2.5 pr-4 text-[#4B6075]">
                        {u.verified_teacher ? 'Teacher' : u.verified_student ? 'Student' : 'Standard'}
                      </td>
                      <td className="py-2.5">
                        {u.id !== user.id && (
                          <button
                            type="button"
                            onClick={() => toggleBan(u.id, !u.is_banned)}
                            className={`rounded-lg px-2.5 py-1 font-semibold ${
                              u.is_banned
                                ? 'bg-[#E6F2EC] border border-[#B5D3C4] text-[#255B41]'
                                : 'bg-[#FAEDED] border border-[#E5C1C3] text-[#9B3439]'
                            }`}
                          >
                            {u.is_banned ? 'Unban' : 'Ban'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'audit' && (
            <div className="glass-panel rounded-2xl p-5 space-y-2.5">
              {data?.auditLogs?.map((a: any) => (
                <div key={a.id} className="border-b border-[#D9E2EC] pb-2 text-xs text-[#4B6075] flex flex-wrap justify-between gap-2">
                  <span>
                    <strong className="text-[#8F601A]">{a.action}</strong> — {a.summary}
                  </span>
                  <span className="font-mono text-[#6B7E91]">
                    {a.actor_name || a.actor_id} · {new Date(a.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </motion.section>
  );
}
