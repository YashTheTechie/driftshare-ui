import { useCallback, useEffect, useState } from 'react';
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
  Sparkles,
  AlignLeft,
} from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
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

const card =
  'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900';
const field =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:border-violet-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500';
const secondary =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:-translate-y-0.5 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700';
const primary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:-translate-y-0.5 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60';
const muted = 'text-slate-500 dark:text-slate-400';
const heading = 'font-bold tracking-tight text-slate-900 dark:text-white';
const markdownStyles =
  'space-y-3 text-sm leading-relaxed text-slate-800 dark:text-slate-100 [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_h3]:text-base [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_code]:rounded [&_code]:bg-slate-200/70 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs dark:[&_code]:bg-slate-800 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-slate-900 [&_pre]:p-3 [&_pre]:text-slate-100 [&_blockquote]:border-l-2 [&_blockquote]:border-violet-500 [&_blockquote]:pl-3 [&_blockquote]:italic [&_a]:text-violet-600 [&_a]:underline dark:[&_a]:text-violet-400';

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
  const [code, setCode] = useState(routeCode ? routeCode.toUpperCase() : '');
  const [password, setPassword] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [share, setShare] = useState(null);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [timeLeft, setTimeLeft] = useState('');
  const [renderMarkdown, setRenderMarkdown] = useState(false);

  const fetchShare = useCallback(async (targetCode, pwd) => {
    const cleanCode = targetCode.trim().toUpperCase();
    if (!cleanCode) return;

    setLoading(true);
    setError('');
    try {
      const data = await getShare(cleanCode, pwd || undefined);
      setShare(data);
      setNeedsPassword(false);
      setRenderMarkdown(false);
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
  }, []);

  useEffect(() => {
    if (routeCode) {
      setCode(routeCode.toUpperCase());
      fetchShare(routeCode, '');
    }
  }, [routeCode, fetchShare]);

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
    <div className="animate-fade-up mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6">
        <h1 className={`text-3xl ${heading}`}>Receive Share</h1>
        <p className={`mt-1 text-sm ${muted}`}>
          Enter the 4-digit code or custom alias (like <span className="font-mono">JAVA-1</span>) to unlock.
        </p>
      </div>

      <form onSubmit={handleSubmit} className={`${card} space-y-4 p-6`}>
        <div className="flex gap-2">
          <input
            type="text"
            maxLength={16}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''));
              setNeedsPassword(false);
              setError('');
            }}
            placeholder="Code or alias (e.g. 4829 or JAVA-1)"
            className={`${field} flex-1 font-mono text-lg tracking-[0.15em] uppercase placeholder:font-sans placeholder:text-sm placeholder:normal-case placeholder:tracking-normal`}
          />
          <button
            type="submit"
            disabled={loading || code.trim().length < 3}
            className={`${primary} shrink-0 px-5 py-3`}
          >
            <Search className="h-4 w-4" />
            {loading ? 'Loading...' : 'Unlock'}
          </button>
        </div>

        {needsPassword && (
          <div className="animate-fade-up rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <label className="mb-2 flex items-center gap-1.5 text-sm font-medium text-amber-700 dark:text-amber-300">
              <Lock className="h-4 w-4" /> This share is password protected
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password and click Unlock"
              autoFocus
              className="w-full rounded-xl border border-amber-500/40 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none dark:bg-slate-900 dark:text-white"
            />
          </div>
        )}

        {error && (
          <p className="animate-fade-up rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}
      </form>

      {share && (
        <div className={`${card} animate-pop-in mt-6 space-y-4 p-6`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-violet-500/15 px-2.5 py-1 text-xs font-medium text-violet-700 dark:text-violet-300">
                {share.contentType}
              </span>
              {share.codeLanguage && (
                <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {share.codeLanguage}
                </span>
              )}
              {share.oneTimeView ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-700 dark:text-rose-300">
                  <Flame className="h-3 w-3" /> Destroyed after this view
                </span>
              ) : (
                timeLeft && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <Clock className="h-3 w-3 text-violet-500" /> {timeLeft}
                  </span>
                )
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {share.contentType === 'TEXT' && share.textContent && (
                <button
                  type="button"
                  onClick={() => setRenderMarkdown((prev) => !prev)}
                  className={secondary}
                >
                  {renderMarkdown ? (
                    <>
                      <AlignLeft className="h-3.5 w-3.5" /> Raw
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-violet-500" /> Render MD/Math
                    </>
                  )}
                </button>
              )}
              {share.contentType === 'CODE' && share.textContent && (
                <button type="button" onClick={handleDownloadCode} className={secondary}>
                  <FileCode2 className="h-3.5 w-3.5" /> .{EXT_MAP[share.codeLanguage] || 'txt'}
                </button>
              )}
              {share.textContent && (
                <button type="button" onClick={handleCopyText} className={secondary}>
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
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
              <div className="max-h-115 overflow-auto rounded-xl border border-slate-200 text-sm dark:border-slate-800">
                <SyntaxHighlighter
                  language={share.codeLanguage || 'text'}
                  style={vscDarkPlus}
                  showLineNumbers
                  customStyle={{ margin: 0, background: '#09090b', padding: '1rem' }}
                >
                  {share.textContent}
                </SyntaxHighlighter>
              </div>
            ) : renderMarkdown ? (
              <div className={`${markdownStyles} max-h-105 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950`}>
                <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                  {share.textContent}
                </ReactMarkdown>
              </div>
            ) : (
              <pre className="max-h-105 overflow-auto whitespace-pre-wrap wrap-break-word rounded-xl border border-slate-200 bg-slate-50 p-4 font-sans text-sm text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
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
                    className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
                  >
                    {isImage && (
                      <img
                        src={file.fileUrl}
                        alt={file.fileName}
                        className="max-h-96 w-full bg-slate-900/5 object-contain dark:bg-black/40"
                      />
                    )}
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <span className="truncate text-sm text-slate-800 dark:text-slate-200">
                        {file.fileName}
                      </span>
                      <a
                        href={file.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        download={file.fileName}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white transition hover:-translate-y-0.5 hover:bg-violet-500"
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
            <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <button type="button" onClick={handleCopyLink} className={secondary}>
                {copiedLink ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Link2 className="h-3.5 w-3.5" />
                )}
                {copiedLink ? 'Link Copied' : 'Copy Link'}
              </button>
              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 transition hover:-translate-y-0.5 hover:bg-emerald-500/20 dark:text-emerald-300"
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