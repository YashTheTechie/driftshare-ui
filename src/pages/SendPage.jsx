import { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  Code2,
  Image as ImageIcon,
  Paperclip,
  Lock,
  Flame,
  Copy,
  Check,
  UploadCloud,
  X,
  ArrowRight,
  Link2,
  Share2,
  History,
  Trash2,
  Clock,
  Tag,
  Eye,
  Pencil,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { createTextShare, createFileShare } from '../api/shareApi';
import { getRecentCodes, saveRecentCode, clearRecentCodes } from '../utils/recentCodes';

const CONTENT_TABS = [
  { id: 'TEXT', label: 'Text', icon: FileText },
  { id: 'CODE', label: 'Code', icon: Code2 },
  { id: 'IMAGE', label: 'Images', icon: ImageIcon },
  { id: 'FILE', label: 'Files', icon: Paperclip },
];

const EXPIRY_PRESETS = [
  { minutes: 15, label: '15 min' },
  { minutes: 60, label: '1 hour' },
  { minutes: 1440, label: '24 hours' },
];

const LANGUAGES = ['javascript', 'java', 'python', 'cpp', 'html', 'css', 'sql', 'json'];

// Shared styles
const card =
  'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900';
const field =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:border-violet-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500';
const secondary =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700';
const primary =
  'rounded-xl bg-violet-600 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:-translate-y-0.5 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60';
const muted = 'text-slate-500 dark:text-slate-400';
const heading = 'font-bold tracking-tight text-slate-900 dark:text-white';
const markdownStyles =
  'space-y-3 text-sm leading-relaxed text-slate-800 dark:text-slate-100 [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_h3]:text-base [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_code]:rounded [&_code]:bg-slate-200/70 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs dark:[&_code]:bg-slate-800 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-slate-900 [&_pre]:p-3 [&_pre]:text-slate-100 [&_blockquote]:border-l-2 [&_blockquote]:border-violet-500 [&_blockquote]:pl-3 [&_blockquote]:italic [&_a]:text-violet-600 [&_a]:underline dark:[&_a]:text-violet-400';

function formatExpiryLabel(minutes) {
  if (minutes === 15) return '15m';
  if (minutes === 60) return '1h';
  return '24h';
}

export default function SendPage() {
  const [contentType, setContentType] = useState('TEXT');
  const [textContent, setTextContent] = useState('');
  const [codeLanguage, setCodeLanguage] = useState('java');
  const [files, setFiles] = useState([]);
  const [password, setPassword] = useState('');
  const [oneTimeView, setOneTimeView] = useState(false);
  const [expiryMinutes, setExpiryMinutes] = useState(1440);
  const [customCode, setCustomCode] = useState('');
  const [previewMarkdown, setPreviewMarkdown] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [pasteToast, setPasteToast] = useState('');
  const [recentCodes, setRecentCodes] = useState(() => getRecentCodes());
  const { state } = useLocation();

  const isFileTab = contentType === 'IMAGE' || contentType === 'FILE';

  const handleReset = useCallback(() => {
    setResult(null);
    setTextContent('');
    setFiles([]);
    setPassword('');
    setOneTimeView(false);
    setExpiryMinutes(1440);
    setCustomCode('');
    setPreviewMarkdown(false);
    setError('');
  }, []);

  useEffect(() => {
    if (state?.fresh) {
      handleReset();
    }
  }, [state?.fresh, handleReset]);

  // Ctrl + V screenshot paste listener
  useEffect(() => {
    if (result) return;
    const handlePaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedImages = [];
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            const ext = blob.type.split('/')[1] || 'png';
            const namedFile = new File([blob], `screenshot-${Date.now()}.${ext}`, {
              type: blob.type,
            });
            pastedImages.push(namedFile);
          }
        }
      }
      if (pastedImages.length > 0) {
        e.preventDefault();
        setContentType('IMAGE');
        setFiles((prev) => [...prev, ...pastedImages]);
        setPasteToast(
          `Attached ${pastedImages.length} pasted screenshot${pastedImages.length > 1 ? 's' : ''}`
        );
        setTimeout(() => setPasteToast(''), 2500);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [result]);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...selected]);
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isFileTab && !textContent.trim()) {
      setError('Please enter some content to share.');
      return;
    }
    if (isFileTab && files.length === 0) {
      setError('Please select or paste at least one file to upload.');
      return;
    }
    if (customCode.trim() && customCode.trim().length < 3) {
      setError('Custom code must be at least 3 characters (or leave blank for a 4-digit code).');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        contentType,
        textContent: textContent.trim() || null,
        codeLanguage: contentType === 'CODE' ? codeLanguage : null,
        password: password.trim() || null,
        oneTimeView,
        expiryMinutes,
        customCode: customCode.trim() || null,
      };

      const data = isFileTab
        ? await createFileShare({ ...payload, files })
        : await createTextShare(payload);

      setResult(data);
      setRecentCodes(saveRecentCode(data));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          'Failed to create share. Make sure the backend is running on port 9050.'
      );
    } finally {
      setLoading(false);
    }
  };

  const shareUrl = result ? `${window.location.origin}/receive/${result.shareCode}` : '';

  const handleCopyCode = async () => {
    if (!result?.shareCode) return;
    await navigator.clipboard.writeText(result.shareCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleWhatsAppShare = () => {
    const msg = `DriftShare code: ${result.shareCode}\nOpen directly: ${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const handleWipeHistory = () => {
    clearRecentCodes();
    setRecentCodes([]);
  };

  if (result) {
    return (
      <div key="result" className="animate-pop-in mx-auto max-w-xl px-4 py-12">
        <div className={`${card} p-8 text-center`}>
          <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">Share Created</p>
          <h2 className={`mt-2 text-2xl ${heading}`}>Your Share Code</h2>

          <div className="mt-5 flex items-center justify-center gap-3">
            <span className="rounded-xl border border-slate-200 bg-slate-50 px-6 py-3 font-mono text-3xl font-bold tracking-[0.18em] text-violet-600 sm:text-4xl dark:border-slate-700 dark:bg-slate-800 dark:text-violet-400">
              {result.shareCode}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className={`${secondary} h-14 w-14 shrink-0 px-0!`}
              title="Copy code"
            >
              {copied ? <Check className="h-5 w-5 text-emerald-500" /> : <Copy className="h-5 w-5" />}
            </button>
          </div>

          <div className="mt-6 flex flex-col items-center">
            <div className="animate-float-slow rounded-2xl border border-slate-200 bg-white p-3 shadow-md">
              <QRCodeSVG value={shareUrl} size={156} bgColor="#ffffff" fgColor="#09090b" marginSize={1} />
            </div>
            <p className={`mt-2 text-xs ${muted}`}>Scan on your phone to open instantly</p>
          </div>

          <div className={`mt-5 flex flex-wrap items-center justify-center gap-2 text-xs ${muted}`}>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 dark:bg-slate-800">
              <Clock className="h-3 w-3 text-violet-500" /> Expires in {formatExpiryLabel(expiryMinutes)}
            </span>
            {result.passwordProtected && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-amber-700 dark:text-amber-300">
                <Lock className="h-3 w-3" /> Password protected
              </span>
            )}
            {result.oneTimeView && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-3 py-1 text-rose-700 dark:text-rose-300">
                <Flame className="h-3 w-3" /> One-time view
              </span>
            )}
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={handleCopyLink} className={secondary}>
              {copiedLink ? <Check className="h-4 w-4 text-emerald-500" /> : <Link2 className="h-4 w-4" />}
              {copiedLink ? 'Link Copied' : 'Copy Link'}
            </button>
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-700 transition hover:-translate-y-0.5 hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <Share2 className="h-4 w-4" /> Share on WhatsApp
            </button>
          </div>

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to={`/receive/${result.shareCode}`}
              className={`${primary} inline-flex items-center justify-center gap-2 px-5 py-2.5`}
            >
              Open Receive View <ArrowRight className="h-4 w-4" />
            </Link>
            <button type="button" onClick={handleReset} className={secondary}>
              Send Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div key="form" className="animate-fade-up mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className={`text-3xl ${heading}`}>Send Ephemerally</h1>
          <p className={`mt-1 text-sm ${muted}`}>
            Share text, code, math notes, images, or files. Press{' '}
            <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              Ctrl+V
            </kbd>{' '}
            anytime to paste a screenshot.
          </p>
        </div>
        {pasteToast && (
          <span className="animate-pop-in rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            {pasteToast}
          </span>
        )}
      </div>

      {/* Type tabs with sliding highlight */}
      <div className={`${card} mb-5 p-1.5`}>
        <div className="relative grid grid-cols-4">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1/4 rounded-xl bg-violet-600 transition-transform duration-500 ease-[cubic-bezier(0.34,1.3,0.64,1)] motion-reduce:transition-none"
            style={{
              transform: `translateX(${CONTENT_TABS.findIndex((t) => t.id === contentType) * 100}%)`,
            }}
          />
          {CONTENT_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-pressed={contentType === id}
              onClick={() => {
                setContentType(id);
                setError('');
              }}
              className={`relative flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
                contentType === id
                  ? 'text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className={`${card} space-y-5 p-6`}>
        {contentType === 'CODE' && (
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Language</label>
            <select
              value={codeLanguage}
              onChange={(e) => setCodeLanguage(e.target.value)}
              className={`${field} w-auto! py-1.5!`}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        )}

        {contentType === 'TEXT' && (
          <div className="flex items-center justify-between">
            <span className={`text-xs ${muted}`}>
              Supports Markdown & LaTeX math (<code className="font-mono">$E = mc^2$</code>)
            </span>
            <button
              type="button"
              onClick={() => setPreviewMarkdown((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-violet-400 hover:text-violet-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:text-violet-400"
            >
              {previewMarkdown ? (
                <>
                  <Pencil className="h-3.5 w-3.5" /> Write
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" /> Preview
                </>
              )}
            </button>
          </div>
        )}

        {isFileTab ? (
          <div className="space-y-3">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center transition hover:border-violet-500 dark:border-slate-700 dark:bg-slate-800/60">
              <UploadCloud className="h-8 w-8 text-violet-500" />
              <span className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                Click to select {contentType === 'IMAGE' ? 'images or press Ctrl+V' : 'files'}
              </span>
              <span className="mt-1 text-xs text-slate-500">
                Up to 10 MB per image/raw file on Cloudinary Free
              </span>
              <input
                type="file"
                multiple
                accept={contentType === 'IMAGE' ? 'image/*' : undefined}
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {files.length > 0 && (
              <ul className="space-y-2">
                {files.map((file, idx) => (
                  <li
                    key={`${file.name}-${idx}`}
                    className="animate-fade-up flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    <span className="truncate text-slate-800 dark:text-slate-200">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      aria-label={`Remove ${file.name}`}
                      className="ml-2 text-slate-500 hover:text-rose-500"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <textarea
              rows={2}
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder="Optional note..."
              className={field}
            />
          </div>
        ) : contentType === 'TEXT' && previewMarkdown ? (
          <div className="min-h-44 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
            {textContent.trim() ? (
              <div className={markdownStyles}>
                <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                  {textContent}
                </ReactMarkdown>
              </div>
            ) : (
              <p className={`text-sm italic ${muted}`}>Nothing to preview yet...</p>
            )}
          </div>
        ) : (
          <textarea
            rows={contentType === 'CODE' ? 10 : 7}
            spellCheck={contentType !== 'CODE'}
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            placeholder={
              contentType === 'CODE'
                ? 'Paste your code snippet here...'
                : 'Type text, Markdown (# Heading), or LaTeX math ($$x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}$$)...'
            }
            className={`${field} ${contentType === 'CODE' ? 'font-mono' : ''}`}
          />
        )}

        {/* Study & Lab Options: Expiry Presets + Custom Code */}
        <div className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2 dark:border-slate-800">
          <div>
            <label className={`mb-1.5 flex items-center gap-1.5 text-xs font-medium ${muted}`}>
              <Clock className="h-3.5 w-3.5" /> Expires after
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {EXPIRY_PRESETS.map((preset) => (
                <button
                  key={preset.minutes}
                  type="button"
                  onClick={() => setExpiryMinutes(preset.minutes)}
                  className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                    expiryMinutes === preset.minutes
                      ? 'border-violet-600 bg-violet-600 text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-violet-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={`mb-1.5 flex items-center gap-1.5 text-xs font-medium ${muted}`}>
              <Tag className="h-3.5 w-3.5" /> Custom code (optional)
            </label>
            <input
              type="text"
              maxLength={16}
              value={customCode}
              onChange={(e) =>
                setCustomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))
              }
              placeholder="e.g. JAVA-1 (blank = random)"
              className={`${field} py-2! font-mono uppercase placeholder:font-sans placeholder:normal-case`}
            />
          </div>
        </div>

        {/* Security Options */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={`mb-1.5 flex items-center gap-1.5 text-xs font-medium ${muted}`}>
              <Lock className="h-3.5 w-3.5" /> Password (optional)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Leave blank for none"
              className={`${field} py-2!`}
            />
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
              <span className="flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-300">
                <Flame className="h-4 w-4 text-rose-500" /> One-time view
              </span>
              <input
                type="checkbox"
                checked={oneTimeView}
                onChange={(e) => setOneTimeView(e.target.checked)}
                className="h-4 w-4 rounded accent-violet-600"
              />
            </label>
          </div>
        </div>

        {error && (
          <p className="animate-fade-up rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className={`${primary} w-full py-3`}>
          {loading
            ? 'Generating Code...'
            : customCode.trim()
              ? `Create Share "${customCode.trim()}"`
              : 'Generate 4-Digit Share Code'}
        </button>
      </form>

      {recentCodes.length > 0 && (
        <div className={`${card} mt-6 p-4`}>
          <div className="mb-3 flex items-center justify-between">
            <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${muted}`}>
              <History className="h-3.5 w-3.5" /> My Recent Codes (this browser)
            </span>
            <button
              type="button"
              onClick={handleWipeHistory}
              className="inline-flex items-center gap-1 text-xs text-slate-500 transition hover:text-rose-500"
            >
              <Trash2 className="h-3 w-3" /> Wipe History
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentCodes.map((item) => (
              <Link
                key={item.shareCode}
                to={`/receive/${item.shareCode}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs transition hover:-translate-y-0.5 hover:border-violet-500 dark:border-slate-700 dark:bg-slate-800"
              >
                <span className="font-mono font-semibold text-violet-600 dark:text-violet-400">
                  {item.shareCode}
                </span>
                <span className="text-slate-500">{item.contentType}</span>
                {item.oneTimeView && <Flame className="h-3 w-3 text-rose-500" />}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}