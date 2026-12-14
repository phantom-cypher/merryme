import React, { useState } from 'react';
import { Flag, Lock, Send, Users } from 'lucide-react';
import { UI_TRANSLATIONS } from '../data/translations';
import type { LanguageCode } from '../types/greeting';
import { reportCloudGreeting, submitGroupContribution } from '../utils/api';

interface RecipientCloudPanelProps {
  slug: string;
  language: LanguageCode;
  groupEnabled: boolean;
  groupLocked: boolean;
  defaultOpenContrib?: boolean;
  onContributionAdded: () => void;
}

export const RecipientCloudPanel: React.FC<RecipientCloudPanelProps> = ({
  slug,
  language,
  groupEnabled,
  groupLocked,
  defaultOpenContrib = false,
  onContributionAdded,
}) => {
  const ui = UI_TRANSLATIONS[language] ?? UI_TRANSLATIONS.en;
  const [showForm, setShowForm] = useState(defaultOpenContrib);
  const [authorName, setAuthorName] = useState('');
  const [showName, setShowName] = useState(true);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  const handleSubmitWish = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);
    try {
      const res = await submitGroupContribution(slug, {
        authorName: authorName.trim() || 'A friend',
        showName,
        message: message.trim(),
      });
      setStatusMsg(res.message);
      setMessage('');
      onContributionAdded();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not submit wish.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await reportCloudGreeting(slug, reportReason.trim());
      setReportStatus(res.message);
      setReportReason('');
      setShowReport(false);
    } catch (err) {
      setReportStatus(err instanceof Error ? err.message : 'Could not send report.');
    }
  };

  return (
    <div className="no-print mx-auto mt-6 w-full max-w-[540px] space-y-3">
      {groupEnabled && !groupLocked && (
        <div className="rounded-2xl border border-white/12 bg-[#121c1a]/90 p-4 text-stone-100 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-amber-300" />
              <span className="text-sm font-semibold">{ui.contributePrompt}</span>
            </div>
            {!showForm && (
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="rounded-xl bg-amber-300 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-200"
              >
                Sign Card
              </button>
            )}
          </div>

          {showForm && (
            <form onSubmit={handleSubmitWish} className="mt-3 space-y-2.5">
              <input
                type="text"
                maxLength={60}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your name (e.g., Ama)"
                className="w-full rounded-xl border border-white/12 bg-[#0b1211] px-3 py-2 text-xs text-stone-100 placeholder:text-stone-500 focus:border-amber-300/70 focus:outline-none"
              />
              <textarea
                rows={3}
                maxLength={400}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a warm Christmas wish to include on this card..."
                className="w-full rounded-xl border border-white/12 bg-[#0b1211] px-3 py-2 text-xs text-stone-100 placeholder:text-stone-500 focus:border-amber-300/70 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-stone-300">
                  <input
                    type="checkbox"
                    checked={showName}
                    onChange={(e) => setShowName(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-white/20 bg-[#0b1211]"
                  />
                  Display my name on card
                </label>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-200 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting ? 'Sending...' : 'Add My Wish'}
                </button>
              </div>
              {statusMsg && <p className="text-xs text-emerald-300">{statusMsg}</p>}
              {errorMsg && <p className="text-xs text-red-300">{errorMsg}</p>}
            </form>
          )}
        </div>
      )}

      {groupEnabled && groupLocked && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs text-stone-400">
          <Lock className="h-3.5 w-3.5" />
          <span>Group wishes have been finalized by the card creator.</span>
        </div>
      )}

      {/* Safety / Report Control */}
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => setShowReport((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] text-stone-400 hover:text-stone-200"
        >
          <Flag className="h-3 w-3" />
          Report spam or unsafe content
        </button>
        {showReport && (
          <form
            onSubmit={handleReport}
            className="flex w-full gap-2 rounded-xl border border-white/10 bg-[#121c1a] p-2.5"
          >
            <input
              type="text"
              required
              minLength={4}
              maxLength={300}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Briefly describe the issue..."
              className="flex-1 rounded-lg border border-white/12 bg-[#0b1211] px-2.5 py-1.5 text-xs text-stone-100 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-400"
            >
              Submit Report
            </button>
          </form>
        )}
        {reportStatus && <p className="text-xs text-amber-200">{reportStatus}</p>}
      </div>
    </div>
  );
};
