import React, { useState, useEffect } from 'react';
import {
  Flag, ShieldAlert, Check, X, AlertCircle, Eye,
  Ban, Trash2, CheckCircle2, XCircle, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Loader from '../ui/Loader.jsx';
import { useRealtimeSync, emitSync } from '../utils/useRealtimeSync.js';

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:10000';

const REPORT_REASONS = [
  'Spam or misleading service description',
  'Inappropriate or abusive behavior',
  'Off-platform payment scam / dispute',
  'No-show or repeated cancellation',
  'Fake profile or impersonation',
  'Other safety concern',
];

// ==========================================
// 1. REPORT MODAL (FR-58)
// ==========================================
export function ReportModal({ target, onClose, user, onRequireSignIn, onReported }) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!target) return null;
  const isGuest = Boolean(user?.isGuest || !user);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isGuest) {
      onClose();
      onRequireSignIn?.();
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${BACKEND_URL}/api/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reported_user_id: target.reported_user_id || null,
          listing_id: target.listing_id || null,
          booking_id: target.booking_id || null,
          reason,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to submit report');
      }

      emitSync(['admin']);
      onReported?.('Report submitted to Gyaan2Gain moderation team.');
      setDescription('');
      onClose();
    } catch (err) {
      setError(err.message);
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
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 14 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 14 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-[1.75rem] sm:rounded-[2rem] bg-white dark:bg-[#141720] border border-slate-200 dark:border-white/10 p-5 sm:p-8 shadow-2xl space-y-5 max-h-[92dvh] overflow-y-auto my-auto"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                <Flag className="w-3.5 h-3.5" /> Safety & Trust Report
              </span>
              <h3 className="text-xl font-extrabold text-slate-950 dark:text-white mt-1 line-clamp-1">
                Report {target.label || 'Content'}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-gray-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-2">
                Reason *
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-[#f4f4f1] dark:bg-[#0d101d] text-sm font-bold text-slate-900 dark:text-white outline-none"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 ml-2">
                Additional Details (Optional)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide any context that will help administrators review this report..."
                className="w-full px-4 py-3 rounded-2xl bg-[#f4f4f1] dark:bg-white/[0.05] text-sm font-medium text-slate-900 dark:text-white outline-none resize-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-full text-xs font-bold text-slate-600 dark:text-gray-400 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold shadow-lg flex items-center gap-1.5 cursor-pointer"
              >
                {submitting ? <Loader size={14} color="#fff" /> : <Flag className="w-3.5 h-3.5" />}
                Submit Report
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ==========================================
// 2. ADMIN MODERATION TAB (FR-60, FR-61, FR-62)
// ==========================================
export function AdminModerationTab({ user, onToast }) {
  const [section, setSection] = useState('reports'); // 'reports' | 'skills'
  const [reports, setReports] = useState([]);
  const [userSkills, setUserSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadModerationData = async ({ silent = false } = {}) => {
    if (!user || user.isGuest) return;
    if (!silent) setLoading(true);
    if (!silent) setError('');
    try {
      const token = await user.getIdToken();
      const headers = { Authorization: `Bearer ${token}` };

      const [repRes, skRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/admin/reports`, { headers }),
        fetch(`${BACKEND_URL}/api/admin/skills`, { headers }),
      ]);

      const repData = await repRes.json();
      const skData = await skRes.json();

      if (!repRes.ok) throw new Error(repData.message || 'Unauthorized admin access');
      setReports(repData.reports || []);
      setUserSkills(skData.skills || []);
    } catch (err) {
      if (!silent) setError(err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadModerationData();
  }, [user]);

  useRealtimeSync(() => loadModerationData({ silent: true }), {
    topics: ['admin', 'profile', 'listings'],
    intervalMs: 6000,
    enabled: Boolean(user && !user.isGuest),
  });

  const handleReportUpdate = async (reportId, status, action = null) => {
    setBusyId(reportId);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, action }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Failed to update report');

      await loadModerationData({ silent: true });
      emitSync(['admin', 'listings', 'profile']);
      onToast?.(`Report marked ${status}${action ? ` (${action})` : ''}`);
    } catch (err) {
      onToast?.(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleSkillModeration = async (skillId, status) => {
    setBusyId(skillId);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${BACKEND_URL}/api/admin/skills/${skillId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Failed to moderate skill');

      setUserSkills((prev) =>
        prev.map((s) => (s.skill_id === skillId ? { ...s, status } : s))
      );
      emitSync(['admin', 'profile', 'listings']);
      onToast?.(`Custom skill set to ${status}`);
    } catch (err) {
      onToast?.(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader size={40} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-[2rem] bg-white dark:bg-[#141720] border border-red-500/20 p-10 text-center max-w-xl mx-auto space-y-3">
        <ShieldAlert className="w-10 h-10 mx-auto text-rose-500" />
        <h2 className="text-xl font-extrabold text-slate-950 dark:text-white">
          Administrator Access Restricted
        </h2>
        <p className="text-sm text-slate-500 dark:text-gray-400">{error}</p>
      </div>
    );
  }

  const openReportsCount = reports.filter((r) => r.status === 'OPEN' || r.status === 'UNDER_REVIEW').length;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="rounded-[1.85rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <ShieldAlert className="w-4 h-4" /> Platform Trust & Moderation
          </span>
          <h2 className="text-2xl font-extrabold text-slate-950 dark:text-white mt-0.5">
            Admin Moderation Console
          </h2>
        </div>

        <div className="flex items-center gap-2 bg-[#f4f4f1] dark:bg-white/5 p-1 rounded-full">
          <button
            type="button"
            onClick={() => setSection('reports')}
            className={`px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
              section === 'reports'
                ? 'bg-[#111318] text-white dark:bg-indigo-600'
                : 'text-slate-600 dark:text-gray-400'
            }`}
          >
            Reports ({openReportsCount} Open)
          </button>
          <button
            type="button"
            onClick={() => setSection('skills')}
            className={`px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
              section === 'skills'
                ? 'bg-[#111318] text-white dark:bg-indigo-600'
                : 'text-slate-600 dark:text-gray-400'
            }`}
          >
            User-Created Skills ({userSkills.length})
          </button>
        </div>
      </div>

      {/* SECTION 1: REPORTS QUEUE */}
      {section === 'reports' && (
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="rounded-[2rem] bg-white dark:bg-[#141720] p-12 text-center text-sm text-slate-500">
              No user or listing reports submitted yet.
            </div>
          ) : (
            reports.map((rep) => {
              const busy = busyId === rep.report_id;
              return (
                <div
                  key={rep.report_id}
                  className="rounded-[1.75rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                          rep.status === 'OPEN'
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                            : rep.status === 'UNDER_REVIEW'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {rep.status}
                      </span>
                      <span className="text-sm font-extrabold text-slate-950 dark:text-white">
                        {rep.reason}
                      </span>
                    </div>

                    {rep.description && (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-gray-300">
                        “{rep.description}”
                      </p>
                    )}

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-gray-400 pt-1">
                      <span>
                        Reported by: <strong className="text-slate-700 dark:text-gray-200">{rep.reporter_name}</strong>
                      </span>
                      {rep.target_user_name && (
                        <span>
                          Target User: <strong className="text-slate-700 dark:text-gray-200">{rep.target_user_name}</strong> ({rep.target_account_status})
                        </span>
                      )}
                      {rep.listing_title && (
                        <span>
                          Listing: <strong className="text-slate-700 dark:text-gray-200">{rep.listing_title}</strong> ({rep.listing_status})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Moderation Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {rep.status === 'OPEN' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReportUpdate(rep.report_id, 'UNDER_REVIEW')}
                        className="px-3.5 py-2 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Mark Under Review
                      </button>
                    )}

                    {rep.listing_id && rep.listing_status === 'ACTIVE' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReportUpdate(rep.report_id, 'RESOLVED', 'PAUSE_LISTING')}
                        className="px-3.5 py-2 rounded-full bg-rose-600 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" /> Pause Listing & Resolve
                      </button>
                    )}

                    {rep.reported_user_id && rep.target_account_status === 'ACTIVE' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReportUpdate(rep.report_id, 'RESOLVED', 'SUSPEND_USER')}
                        className="px-3.5 py-2 rounded-full bg-[#111318] dark:bg-rose-500/20 dark:text-rose-300 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Suspend User
                      </button>
                    )}

                    {rep.status !== 'RESOLVED' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReportUpdate(rep.report_id, 'RESOLVED')}
                        className="px-3.5 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Resolve
                      </button>
                    )}

                    {rep.status !== 'DISMISSED' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReportUpdate(rep.report_id, 'DISMISSED')}
                        className="px-3.5 py-2 rounded-full bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-gray-300 text-xs font-bold cursor-pointer"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SECTION 2: USER-CREATED SKILLS MODERATION */}
      {section === 'skills' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {userSkills.length === 0 ? (
            <div className="col-span-full rounded-[2rem] bg-white dark:bg-[#141720] p-12 text-center text-sm text-slate-500">
              No user-created skills found.
            </div>
          ) : (
            userSkills.map((sk) => {
              const busy = busyId === sk.skill_id;
              return (
                <div
                  key={sk.skill_id}
                  className="rounded-[1.75rem] bg-white dark:bg-[#141720] border border-slate-200/70 dark:border-white/10 p-5 flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                        <Sparkles className="w-3 h-3" /> USER SKILL
                      </span>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                          sk.status === 'APPROVED'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : sk.status === 'REJECTED'
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                            : 'bg-amber-500/15 text-amber-700'
                        }`}
                      >
                        {sk.status}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-950 dark:text-white">
                      {sk.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">
                      Proposed by {sk.creator_name}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
                    <button
                      type="button"
                      disabled={busy || sk.status === 'APPROVED'}
                      onClick={() => handleSkillModeration(sk.skill_id, 'APPROVED')}
                      className="flex-1 py-2 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={busy || sk.status === 'REJECTED'}
                      onClick={() => handleSkillModeration(sk.skill_id, 'REJECTED')}
                      className="flex-1 py-2 rounded-xl bg-rose-600 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}