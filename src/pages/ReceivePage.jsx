import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Search,
  Lock,
  Copy,
  Check,
  Download,
  Flame,
  Clock,
  Link2,
  Share2,
  FileCode2,
} from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { getShare } from '../api/shareApi';

const EXT_MAP = {
  javascript: 'js',
  java: 'java',
  python: 'py',
  cpp: 'cpp',
  html: 'html',
  css: 'css',
  sql: 'sql',
  json: 'json',
};

function formatTimeLeft(expiresAt) {
  if (!expiresAt) return '';
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'Expired';
  const totalSec = Math.floor(diff / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s left`;
}

export default function ReceivePage() {
  const { code: routeCode } = useParams();
  const [code, setCode] = useState(routeCode || '');
  const [password, setPassword] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [share, setShare] = useState(null);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [timeLeft, setTimeLeft] = useState('');

  const fetchShare = async (targetCode, pwd) => {
    const cleanCode = targetCode.trim();
    if (!cleanCode) return;

    setLoading(true);
    setError('');
    try {
      const data = await getShare(cleanCode, pwd || undefined);
      setShare(data);
      setNeedsPassword(false);
    } catch (err) {
      const status = err.response?.status;
      if (status === 401) {
        setNeedsPassword(true);
        setError('');
      } else if (status === 403) {
        setNeedsPassword(true);
        setError('Incorrect password. Please try again.');
      } else if (status === 404) {
        setShare(null);
        setNeedsPassword(false);
        setError('Share code not found or already destroyed.');
      } else if (status === 410) {
        setShare(null);
        setNeedsPassword(false);
        setError('This share has expired.');
      } else {
        setError('Could not fetch share. Make sure the backend is running.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeCode) {
      setCode(routeCode);
      fetchShare(routeCode, '');
    }
  }, [routeCode]);

  // Live expiry countdown
  useEffect(() => {
    if (!share?.expiresAt || share.oneTimeView) {
      setTimeLeft('');
      return;
    }
    setTimeLeft(formatTimeLeft(share.expiresAt));
    const timer = setInterval(() => {
      setTimeLeft(formatTimeLeft(share.expiresAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [share]);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchShare(code, needsPassword ? password : '');
  };

  const handleCopyText = async () => {
    if (!share?.textContent) return;
    await navigator.clipboard.writeText(share.textContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadCode = () => {
    if (!share?.textContent) return;
    const ext = EXT_MAP[share.codeLanguage] || 'txt';
    const blob = new Blob([share.textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `driftshare-${share.shareCode}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const shareUrl = share ? `${window.location.origin}/receive/${share.shareCode}` : '';

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleWhatsAppShare = () => {
    const msg = `DriftShare code: ${share.shareCode}\nOpen directly: ${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-white">Receive Share</h1>
        <p className="mt-1 text-sm text-zinc-400">Enter the 4-digit code to unlock the content.</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6"
      >
        <div className="flex gap-2">
          <input
            type="text"
            maxLength={4}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, ''));
              setNeedsPassword(false);
              setError('');
            }}
            placeholder="4-digit code (e.g. 4829)"
            className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 font-mono text-lg tracking-[0.2em] text-white placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || code.length < 4}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            {loading ? 'Loading...' : 'Unlock'}
          </button>
        </div>

        {needsPassword && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <label className="mb-2 flex items-center gap-1.5 text-sm font-medium text-amber-300">
              <Lock className="h-4 w-4" /> This share is password protected
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password and click Unlock"
              autoFocus
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
        )}

        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}
      </form>

      {share && (
        <div className="mt-6 space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-300">
                {share.contentType}
              </span>
              {share.codeLanguage && (
                <span className="rounded-md bg-zinc-800 px-2.5 py-1 font-mono text-xs text-zinc-300">
                  {share.codeLanguage}
                </span>
              )}
              {share.oneTimeView ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-300">
                  <Flame className="h-3 w-3" /> Destroyed after this view
                </span>
              ) : (
                timeLeft && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-zinc-800 px-2.5 py-1 font-mono text-xs text-zinc-300">
                    <Clock className="h-3 w-3 text-indigo-400" /> {timeLeft}
                  </span>
                )
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {share.contentType === 'CODE' && share.textContent && (
                <button
                  type="button"
                  onClick={handleDownloadCode}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
                >
                  <FileCode2 className="h-3.5 w-3.5" /> .{EXT_MAP[share.codeLanguage] || 'txt'}
                </button>
              )}
              {share.textContent && (
                <button
                  type="button"
                  onClick={handleCopyText}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {share.textContent &&
            (share.contentType === 'CODE' ? (
              <div className="max-h-[460px] overflow-auto rounded-xl border border-zinc-800 text-sm">
                <SyntaxHighlighter
                  language={share.codeLanguage || 'text'}
                  style={vscDarkPlus}
                  showLineNumbers
                  customStyle={{ margin: 0, background: '#09090b', padding: '1rem' }}
                >
                  {share.textContent}
                </SyntaxHighlighter>
              </div>
            ) : (
              <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-zinc-800 bg-zinc-950 p-4 font-sans text-sm text-zinc-100">
                {share.textContent}
              </pre>
            ))}

          {share.files?.length > 0 && (
            <div className="space-y-3">
              {share.files.map((file, idx) => {
                const isImage = file.mimeType?.startsWith('image/');
                return (
                  <div
                    key={`${file.fileUrl}-${idx}`}
                    className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950"
                  >
                    {isImage && (
                      <img
                        src={file.fileUrl}
                        alt={file.fileName}
                        className="max-h-96 w-full bg-black/40 object-contain"
                      />
                    )}
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <span className="truncate text-sm text-zinc-200">{file.fileName}</span>
                      <a
                        href={file.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        download={file.fileName}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!share.oneTimeView && (
            <div className="flex flex-wrap gap-2 border-t border-zinc-800 pt-3">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Link2 className="h-3.5 w-3.5" />}
                {copiedLink ? 'Link Copied' : 'Copy Link'}
              </button>
              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
              >
                <Share2 className="h-3.5 w-3.5" /> Share on WhatsApp
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}