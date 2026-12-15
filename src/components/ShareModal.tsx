import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  CalendarClock,
  Check,
  CloudUpload,
  Copy,
  Download,
  FileCode2,
  Film,
  ImageDown,
  Lock,
  Mail,
  MessageCircle,
  Printer,
  QrCode,
  Share2,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { GreetingCardData, GroupContribution } from '../types/greeting';
import {
  cancelSchedule,
  checkBackendHealth,
  createScheduledDelivery,
  fetchModerationQueue,
  fetchSchedules,
  getSavedAdminToken,
  moderateContribution,
  publishGreetingToCloud,
  updateCloudGreeting,
  updateCloudPrivacy,
  updateSchedule,
  type ScheduledDelivery,
  type ServerCapabilities,
} from '../utils/api';
import {
  buildSafeFilename,
  exportAnimatedVideo,
  exportCardAsPng,
  exportStandaloneHtml,
} from '../utils/export';
import { trackEvent } from '../utils/analytics';
import { buildShareUrl } from '../utils/share';

interface ShareModalProps {
  isOpen: boolean;
  card: GreetingCardData;
  onCardUpdate: (patch: Partial<GreetingCardData>) => void;
  onClose: () => void;
}

type ModalTab = 'share' | 'group' | 'schedule' | 'download';

const COMMON_TIMEZONES = [
  'Africa/Accra',
  'UTC',
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/Paris',
  'Africa/Lagos',
];

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  card,
  onCardUpdate,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('share');
  const [includePhotoInLink, setIncludePhotoInLink] = useState(true);
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [videoProgress, setVideoProgress] = useState<number | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Backend capabilities & cloud publish state
  const [backendAvailable, setBackendAvailable] = useState<boolean | null>(null);
  const [capabilities, setCapabilities] = useState<ServerCapabilities | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);

  // Privacy & Group state
  const [passcodeInput, setPasscodeInput] = useState('');
  const [requireModeration, setRequireModeration] = useState(false);
  const [showContributorNames, setShowContributorNames] = useState(true);
  const [groupLocked, setGroupLocked] = useState(false);
  const [modQueue, setModQueue] = useState<GroupContribution[]>([]);

  // Scheduler state
  const detectedTz = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }, []);
  const [schedRecipient, setSchedRecipient] = useState(card.recipientName || '');
  const [schedEmail, setSchedEmail] = useState('');
  const [schedChannel, setSchedChannel] = useState<'link' | 'email'>('link');
  const [schedTimezone, setSchedTimezone] = useState(detectedTz);
  const [schedDateTime, setSchedDateTime] = useState(() => {
    const d = new Date(Date.now() + 60 * 60 * 1000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [schedules, setSchedules] = useState<ScheduledDelivery[]>([]);

  const adminToken = card.cloudSlug ? getSavedAdminToken(card.cloudSlug) : null;

  const shareInfo = useMemo(
    () => buildShareUrl(card, undefined, includePhotoInLink),
    [card, includePhotoInLink]
  );

  const cloudPublicUrl = useMemo(() => {
    if (!card.cloudSlug || typeof window === 'undefined') return null;
    return `${window.location.origin}/g/${card.cloudSlug}`;
  }, [card.cloudSlug]);

  const primaryQrUrl = cloudPublicUrl || shareInfo.url;

  useEffect(() => {
    if (!isOpen) return;
    void checkBackendHealth().then((res) => {
      setBackendAvailable(res.available);
      if (res.capabilities) setCapabilities(res.capabilities);
    });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !card.cloudSlug || !adminToken || !backendAvailable) return;
    void fetchModerationQueue(card.cloudSlug, adminToken)
      .then(setModQueue)
      .catch(() => {});
    void fetchSchedules(card.cloudSlug, adminToken)
      .then(setSchedules)
      .catch(() => {});
  }, [isOpen, card.cloudSlug, adminToken, backendAvailable]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    QRCode.toDataURL(primaryQrUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#1c1917', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, primaryQrUrl]);

  if (!isOpen) return null;

  const ensureCloudPublished = async (): Promise<{ slug: string; token: string } | null> => {
    setCloudError(null);
    setCloudNotice(null);
    if (card.cloudSlug && adminToken) {
      await updateCloudGreeting(card.cloudSlug, adminToken, card);
      return { slug: card.cloudSlug, token: adminToken };
    }
    setIsPublishing(true);
    try {
      const published = await publishGreetingToCloud(card, {
        passcode: passcodeInput.trim() || undefined,
        groupEnabled: true,
        showContributorNames,
        requireModeration,
      });
      onCardUpdate({ cloudSlug: published.slug });
      setCloudNotice(`Published hosted greeting at /g/${published.slug}`);
      return { slug: published.slug, token: published.adminToken };
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Could not connect to MERRYME server.');
      return null;
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCopy = async (textToCopy: string) => {
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      trackEvent('share_clicked', { channel: 'copy_link' });
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setExportError('Clipboard access was blocked. Please copy the link manually.');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title: card.title || 'MERRYME Greeting Card',
        text: `${card.senderName ? `${card.senderName} sent you a greeting` : 'Someone sent you a greeting'} on MERRYME!`,
        url: cloudPublicUrl || shareInfo.url,
      });
      trackEvent('share_clicked', { channel: 'native' });
    } catch {
      // Cancelled
    }
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setCloudError(null);
    setCloudNotice(null);
    const published = await ensureCloudPublished();
    if (!published) return;

    const deliverAtUtc = new Date(schedDateTime).getTime();
    if (!Number.isFinite(deliverAtUtc)) {
      setCloudError('Please pick a valid future date and time.');
      return;
    }

    try {
      const created = await createScheduledDelivery(published.token, {
        slug: published.slug,
        recipientName: schedRecipient.trim() || card.recipientName || 'Recipient',
        recipientEmail: schedChannel === 'email' ? schedEmail.trim() : undefined,
        deliveryChannel: schedChannel,
        timezone: schedTimezone,
        deliverAtUtc,
      });
      setSchedules((prev) => [...prev, created]);
      setCloudNotice(`Scheduled delivery saved (status: ${created.status}).`);
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Failed to schedule delivery.');
    }
  };

  const handleReschedulePlusOneHour = async (sched: ScheduledDelivery) => {
    if (!adminToken) return;
    try {
      await updateSchedule(sched.id, adminToken, {
        deliverAtUtc: Math.max(Date.now() + 3600_000, sched.deliverAtUtc + 3600_000),
      });
      if (card.cloudSlug) {
        setSchedules(await fetchSchedules(card.cloudSlug, adminToken));
      }
      setCloudNotice('Rescheduled +1 hour.');
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Reschedule failed.');
    }
  };

  const handleCancelSchedule = async (schedId: string) => {
    if (!adminToken || !card.cloudSlug) return;
    try {
      await cancelSchedule(schedId, adminToken);
      setSchedules(await fetchSchedules(card.cloudSlug, adminToken));
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Cancel failed.');
    }
  };

  const handleSavePrivacy = async () => {
    setCloudError(null);
    const published = await ensureCloudPublished();
    if (!published) return;
    try {
      await updateCloudPrivacy(published.slug, published.token, {
        isPublic: card.isPublic,
        passcode: passcodeInput.trim(),
        requireModeration,
        showContributorNames,
        groupLocked,
      });
      setCloudNotice('Privacy & group settings updated on server.');
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Could not save privacy settings.');
    }
  };

  const handleModerate = async (id: string, status: 'approved' | 'hidden' | 'delete') => {
    if (!card.cloudSlug || !adminToken) return;
    await moderateContribution(card.cloudSlug, adminToken, id, status);
    setModQueue(await fetchModerationQueue(card.cloudSlug, adminToken));
  };

  const activeShareTarget = cloudPublicUrl || shareInfo.url;
  const shareText = encodeURIComponent(
    `I made an animated greeting card for you on MERRYME: ${activeShareTarget}`
  );
  const emailSubject = encodeURIComponent(card.title || 'A Special Greeting For You');
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(activeShareTarget)}`;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="custom-scrollbar max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-white/12 bg-[#131e1c] p-5 text-stone-100 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="share-modal-title"
              className="font-editorial text-2xl font-semibold text-[#fbf6ec] sm:text-3xl"
            >
              Share, Collaborate, Schedule &amp; Export
            </h2>
            <p className="mt-1 text-xs text-stone-400">
              Send via link or QR, collect group wishes, schedule delivery, or download keepsakes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-stone-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="mt-4 grid grid-cols-4 gap-1 rounded-2xl border border-white/10 bg-[#0c1413] p-1">
          {(
            [
              ['share', 'Share & QR', <Share2 key="s" className="h-3.5 w-3.5" />],
              ['group', 'Group Card', <Users key="g" className="h-3.5 w-3.5" />],
              ['schedule', 'Schedule', <CalendarClock key="c" className="h-3.5 w-3.5" />],
              ['download', 'Download', <Download key="d" className="h-3.5 w-3.5" />],
            ] as const
          ).map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                activeTab === id
                  ? 'bg-amber-300 text-stone-950'
                  : 'text-stone-400 hover:text-stone-100'
              }`}
            >
              {icon}
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{label.split(' ')[0]}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: SHARE & QR */}
        {activeTab === 'share' && (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#0c1413] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-200/80">
                  {cloudPublicUrl ? 'Hosted Public Greeting Link (OG Preview Ready)' : 'Instant Share Link'}
                </span>
                <span className="text-[11px] text-stone-400">
                  {activeShareTarget.length.toLocaleString()} chars
                </span>
              </div>

              <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  readOnly
                  value={activeShareTarget}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 rounded-xl border border-white/12 bg-[#121c1a] px-3 py-2 text-xs text-stone-200 focus:outline-none"
                  aria-label="Shareable greeting URL"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(activeShareTarget)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-300 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-200"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-800" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? 'Copied!' : 'Copy Link'}</span>
                </button>
              </div>

              {backendAvailable && !cloudPublicUrl && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/20 bg-amber-300/5 px-3 py-2">
                  <span className="text-[11px] text-amber-100">
                    Want a short <code>/g/...</code> URL with rich WhatsApp/Facebook link previews?
                  </span>
                  <button
                    type="button"
                    disabled={isPublishing}
                    onClick={() => void ensureCloudPublished()}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-300 px-2.5 py-1 text-[11px] font-bold text-stone-950 hover:bg-amber-200 disabled:opacity-50"
                  >
                    <CloudUpload className="h-3 w-3" />
                    {isPublishing ? 'Publishing...' : 'Create Short Link'}
                  </button>
                </div>
              )}

              {!cloudPublicUrl && card.photoDataUrl && (
                <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-stone-300">
                    <input
                      type="checkbox"
                      checked={includePhotoInLink}
                      onChange={(e) => setIncludePhotoInLink(e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-[#121c1a] text-amber-300"
                    />
                    Include custom photo in link
                  </label>
                  {shareInfo.isLongUrl && includePhotoInLink && (
                    <span className="text-[11px] text-amber-300">
                      Long URL due to photo—uncheck or create short link.
                    </span>
                  )}
                </div>
              )}

              {/* Social Share Channels */}
              <div className="mt-3.5 flex flex-wrap gap-2">
                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-stone-100 hover:bg-white/[0.11]"
                  >
                    <Share2 className="h-3.5 w-3.5 text-amber-300" />
                    System Share
                  </button>
                )}
                <a
                  href={`https://wa.me/?text=${shareText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('share_clicked', { channel: 'whatsapp' })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-stone-100 hover:bg-white/[0.11]"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                  WhatsApp
                </a>
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('share_clicked', { channel: 'facebook' })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-stone-100 hover:bg-white/[0.11]"
                >
                  <Share2 className="h-3.5 w-3.5 text-blue-400" />
                  Facebook
                </a>
                <a
                  href={`mailto:?subject=${emailSubject}&body=${shareText}`}
                  onClick={() => trackEvent('share_clicked', { channel: 'email' })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-stone-100 hover:bg-white/[0.11]"
                >
                  <Mail className="h-3.5 w-3.5 text-sky-400" />
                  Email
                </a>
                <a
                  href={`sms:?&body=${shareText}`}
                  onClick={() => trackEvent('share_clicked', { channel: 'sms' })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-stone-100 hover:bg-white/[0.11]"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-indigo-400" />
                  SMS
                </a>
              </div>
            </div>

            {/* QR Code Box */}
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-[#0c1413] p-4 sm:flex-row">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="QR code to open greeting card"
                  className="h-32 w-32 shrink-0 rounded-xl bg-white p-1.5 shadow-md"
                />
              ) : (
                <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-xl bg-white/10 text-center text-xs text-stone-400">
                  Link too long for QR
                </div>
              )}
              <div className="text-center sm:text-left">
                <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-200 sm:justify-start">
                  <QrCode className="h-3.5 w-3.5" />
                  Scannable QR Greeting
                </div>
                <p className="mt-1 text-xs text-stone-400">
                  Print on gift tags or holiday envelopes—scanning opens the animated reveal directly.
                </p>
                {qrDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      const a = document.createElement('a');
                      a.href = qrDataUrl;
                      a.download = buildSafeFilename(card, 'qr.png');
                      a.click();
                      trackEvent('export_downloaded', { format: 'qr' });
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-stone-100 hover:bg-white/[0.12]"
                  >
                    <Download className="h-3.5 w-3.5 text-amber-300" />
                    Download QR PNG
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: GROUP CARD & PRIVACY */}
        {activeTab === 'group' && (
          <div className="mt-5 space-y-4">
            {backendAvailable === false ? (
              <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100">
                Group greetings, contributor moderation, and server-side privacy locks require the MERRYME Node server (<code>npm run server</code>) running alongside the app. Local editing, QR codes, compressed links, and downloads work without a server.
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-white/10 bg-[#0c1413] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-200/85">
                      <ShieldCheck className="h-4 w-4" />
                      Privacy &amp; Group Controls
                    </div>
                    <button
                      type="button"
                      disabled={isPublishing}
                      onClick={() => void handleSavePrivacy()}
                      className="rounded-xl bg-amber-300 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-200 disabled:opacity-50"
                    >
                      {card.cloudSlug ? 'Save Settings' : 'Publish Group Card'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
                    <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#121c1a] px-3 py-2 text-stone-200">
                      <input
                        type="checkbox"
                        checked={card.isPublic}
                        onChange={(e) => onCardUpdate({ isPublic: e.target.checked })}
                        className="h-4 w-4 rounded"
                      />
                      Allow public listing metadata
                    </label>
                    <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#121c1a] px-3 py-2 text-stone-200">
                      <input
                        type="checkbox"
                        checked={showContributorNames}
                        onChange={(e) => setShowContributorNames(e.target.checked)}
                        className="h-4 w-4 rounded"
                      />
                      Display contributor names
                    </label>
                    <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#121c1a] px-3 py-2 text-stone-200">
                      <input
                        type="checkbox"
                        checked={requireModeration}
                        onChange={(e) => setRequireModeration(e.target.checked)}
                        className="h-4 w-4 rounded"
                      />
                      Approve wishes before showing
                    </label>
                    <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#121c1a] px-3 py-2 text-stone-200">
                      <input
                        type="checkbox"
                        checked={groupLocked}
                        onChange={(e) => setGroupLocked(e.target.checked)}
                        className="h-4 w-4 rounded"
                      />
                      Lock new contributions
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-stone-400" />
                    <input
                      type="password"
                      maxLength={40}
                      value={passcodeInput}
                      onChange={(e) => setPasscodeInput(e.target.value)}
                      placeholder="Optional recipient passcode (leave blank for link-only access)"
                      className="flex-1 rounded-xl border border-white/12 bg-[#121c1a] px-3 py-2 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none"
                    />
                  </div>
                </div>

                {card.cloudSlug && typeof window !== 'undefined' && (
                  <div className="rounded-2xl border border-white/10 bg-[#0c1413] p-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-amber-200/80">
                      Contributor Invite Link
                    </div>
                    <p className="mt-1 text-xs text-stone-400">
                      Share this link with friends, family, or teammates to add their wishes:
                    </p>
                    <div className="mt-2 flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={`${window.location.origin}/g/${card.cloudSlug}?contribute=1`}
                        className="flex-1 rounded-xl border border-white/12 bg-[#121c1a] px-3 py-2 text-xs text-stone-200"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(`${window.location.origin}/g/${card.cloudSlug}?contribute=1`)
                        }
                        className="rounded-xl bg-amber-300 px-3 py-2 text-xs font-bold text-stone-950"
                      >
                        Copy Invite
                      </button>
                    </div>

                    {/* Creator Moderation Queue */}
                    <div className="mt-4">
                      <div className="mb-2 text-xs font-semibold text-stone-200">
                        Submitted Wishes ({modQueue.length})
                      </div>
                      {modQueue.length === 0 ? (
                        <p className="text-xs text-stone-400">
                          No group wishes yet. Share the invite link above!
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {modQueue.map((c) => (
                            <div
                              key={c.id}
                              className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-[#121c1a] p-2.5 text-xs"
                            >
                              <div>
                                <div className="font-semibold text-stone-100">
                                  {c.authorName}{' '}
                                  <span className="ml-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase text-amber-200">
                                    {c.status}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-stone-300">{c.message}</p>
                              </div>
                              <div className="flex shrink-0 gap-1">
                                {c.status !== 'approved' && (
                                  <button
                                    type="button"
                                    onClick={() => void handleModerate(c.id, 'approved')}
                                    className="rounded bg-emerald-500/20 px-2 py-1 text-[11px] font-semibold text-emerald-200"
                                  >
                                    Approve
                                  </button>
                                )}
                                {c.status !== 'hidden' && (
                                  <button
                                    type="button"
                                    onClick={() => void handleModerate(c.id, 'hidden')}
                                    className="rounded bg-white/10 px-2 py-1 text-[11px] text-stone-300"
                                  >
                                    Hide
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void handleModerate(c.id, 'delete')}
                                  className="rounded p-1 text-red-300 hover:bg-red-500/20"
                                  aria-label="Delete wish"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 3: REAL BACKEND SCHEDULED DELIVERY */}
        {activeTab === 'schedule' && (
          <div className="mt-5 space-y-4">
            {backendAvailable === false ? (
              <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100">
                Scheduled delivery requires the MERRYME Node + SQLite scheduler (<code>npm run server</code>). MERRYME never simulates scheduling with browser timers.
              </div>
            ) : (
              <>
                <form
                  onSubmit={handleCreateSchedule}
                  className="space-y-3 rounded-2xl border border-white/10 bg-[#0c1413] p-4"
                >
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-200/85">
                    Schedule Real Server Delivery
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={schedRecipient}
                      onChange={(e) => setSchedRecipient(e.target.value)}
                      placeholder="Recipient name"
                      className="rounded-xl border border-white/12 bg-[#121c1a] px-3 py-2 text-xs text-stone-100 focus:outline-none"
                    />
                    <select
                      value={schedChannel}
                      onChange={(e) => setSchedChannel(e.target.value as 'link' | 'email')}
                      className="rounded-xl border border-white/12 bg-[#121c1a] px-3 py-2 text-xs text-stone-100 focus:outline-none"
                    >
                      <option value="link">Scheduled Hosted Greeting Link</option>
                      <option value="email">
                        Email Dispatch{' '}
                        {capabilities?.emailDispatchConfigured ? '(Configured)' : '(Requires Env Key)'}
                      </option>
                    </select>
                  </div>

                  {schedChannel === 'email' && (
                    <div className="space-y-1.5">
                      <input
                        type="email"
                        required
                        value={schedEmail}
                        onChange={(e) => setSchedEmail(e.target.value)}
                        placeholder="Recipient email address"
                        className="w-full rounded-xl border border-white/12 bg-[#121c1a] px-3 py-2 text-xs text-stone-100 focus:outline-none"
                      />
                      {!capabilities?.emailDispatchConfigured && (
                        <p className="text-[11px] text-amber-200">
                          Note: No external email key (<code>RESEND_API_KEY</code> or{' '}
                          <code>MERRYME_EMAIL_WEBHOOK_URL</code>) is configured on this server; the scheduler will activate the link at the due time and mark email dispatch as unconfigured.
                        </p>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="datetime-local"
                      required
                      value={schedDateTime}
                      onChange={(e) => setSchedDateTime(e.target.value)}
                      className="rounded-xl border border-white/12 bg-[#121c1a] px-3 py-2 text-xs text-stone-100 focus:outline-none"
                    />
                    <select
                      value={schedTimezone}
                      onChange={(e) => setSchedTimezone(e.target.value)}
                      className="rounded-xl border border-white/12 bg-[#121c1a] px-3 py-2 text-xs text-stone-100 focus:outline-none"
                    >
                      {Array.from(new Set([detectedTz, ...COMMON_TIMEZONES])).map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isPublishing}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 py-2.5 text-xs font-bold text-stone-950 hover:bg-amber-200 disabled:opacity-50"
                  >
                    <CalendarClock className="h-4 w-4" />
                    {isPublishing ? 'Saving...' : 'Schedule Delivery'}
                  </button>
                </form>

                {/* Scheduled Jobs List */}
                <div className="rounded-2xl border border-white/10 bg-[#0c1413] p-4">
                  <div className="mb-2 text-xs font-semibold text-stone-200">
                    Scheduled Deliveries ({schedules.length})
                  </div>
                  {schedules.length === 0 ? (
                    <p className="text-xs text-stone-400">No deliveries scheduled for this card yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {schedules.map((s) => (
                        <div
                          key={s.id}
                          className="rounded-xl border border-white/10 bg-[#121c1a] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-stone-100">
                              {s.recipientName} ({s.deliveryChannel})
                            </span>
                            <span className="rounded-full bg-amber-300/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-200">
                              {s.status}
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] text-stone-400">
                            Due: {new Date(s.deliverAtUtc).toLocaleString()} ({s.timezone})
                          </div>
                          {s.statusDetail && (
                            <div className="mt-1 text-[11px] text-stone-300">{s.statusDetail}</div>
                          )}
                          {s.status === 'scheduled' && (
                            <div className="mt-2 flex gap-2">
                              <button
                                type="button"
                                onClick={() => void handleReschedulePlusOneHour(s)}
                                className="rounded-lg border border-white/15 px-2 py-1 text-[11px] text-stone-200 hover:bg-white/10"
                              >
                                +1 Hour
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleCancelSchedule(s.id)}
                                className="rounded-lg border border-red-400/30 px-2 py-1 text-[11px] text-red-200 hover:bg-red-500/15"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 4: DOWNLOADS & PRINT */}
        {activeTab === 'download' && (
          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={async () => {
                setExportError(null);
                setExportStatus('Rendering high-res PNG...');
                try {
                  await exportCardAsPng(card);
                  trackEvent('export_downloaded', { format: 'png' });
                  setExportStatus('PNG downloaded!');
                } catch (err) {
                  setExportError(err instanceof Error ? err.message : 'PNG export failed.');
                  setExportStatus(null);
                }
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-[#0c1413] px-4 py-3 text-left transition hover:border-amber-300/45 hover:bg-white/[0.05]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                  <ImageDown className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-stone-100">High-Res PNG Card</div>
                  <div className="text-xs text-stone-400">1200×1600 print &amp; social ready</div>
                </div>
              </div>
              <Download className="h-4 w-4 text-stone-400" />
            </button>

            <button
              type="button"
              disabled={videoProgress !== null}
              onClick={async () => {
                setExportError(null);
                setVideoProgress(0);
                setExportStatus('Recording animated greeting video...');
                try {
                  const res = await exportAnimatedVideo(card, (pct) => setVideoProgress(pct));
                  trackEvent('export_downloaded', { format: res.extension });
                  setExportStatus(`Animated .${res.extension} video downloaded!`);
                } catch (err) {
                  setExportError(err instanceof Error ? err.message : 'Video export failed.');
                  setExportStatus(null);
                } finally {
                  setVideoProgress(null);
                }
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-[#0c1413] px-4 py-3 text-left transition hover:border-amber-300/45 hover:bg-white/[0.05] disabled:opacity-60"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-400/15 text-rose-300">
                  <Film className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-stone-100">
                    {videoProgress !== null
                      ? `Recording Video (${videoProgress}%)...`
                      : 'Animated Video Loop'}
                  </div>
                  <div className="text-xs text-stone-400">4.2s animated particle greeting</div>
                </div>
              </div>
              <Download className="h-4 w-4 text-stone-400" />
            </button>

            <button
              type="button"
              onClick={() => {
                setExportError(null);
                exportStandaloneHtml(card);
                trackEvent('export_downloaded', { format: 'html' });
                setExportStatus('Offline interactive HTML card downloaded!');
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-[#0c1413] px-4 py-3 text-left transition hover:border-amber-300/45 hover:bg-white/[0.05]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                  <FileCode2 className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-stone-100">Offline Interactive HTML</div>
                  <div className="text-xs text-stone-400">Opens with reveal &amp; particles offline</div>
                </div>
              </div>
              <Download className="h-4 w-4 text-stone-400" />
            </button>

            <button
              type="button"
              onClick={() => {
                trackEvent('export_downloaded', { format: 'print' });
                window.print();
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-[#0c1413] px-4 py-3 text-left transition hover:border-amber-300/45 hover:bg-white/[0.05]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-stone-200">
                  <Printer className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-stone-100">Print or Save as PDF</div>
                  <div className="text-xs text-stone-400">Clean print layout without UI clutter</div>
                </div>
              </div>
              <Printer className="h-4 w-4 text-stone-400" />
            </button>
          </div>
        )}

        {(exportStatus || cloudNotice) && (
          <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2 text-xs font-medium text-emerald-200">
            {cloudNotice || exportStatus}
          </div>
        )}
        {(exportError || cloudError) && (
          <div className="mt-4 rounded-xl border border-red-400/30 bg-red-500/15 px-3.5 py-2 text-xs font-medium text-red-200">
            {cloudError || exportError}
          </div>
        )}
      </div>
    </div>
  );
};
