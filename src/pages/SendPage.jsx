import { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { createTextShare, createFileShare } from '../api/shareApi';
import { getRecentCodes, saveRecentCode, clearRecentCodes } from '../utils/recentCodes';

const CONTENT_TABS = [
  { id: 'TEXT', label: 'Text', icon: FileText },
  { id: 'CODE', label: 'Code', icon: Code2 },
  { id: 'IMAGE', label: 'Images', icon: ImageIcon },
  { id: 'FILE', label: 'Files', icon: Paperclip },
];

const LANGUAGES = ['javascript', 'java', 'python', 'cpp', 'html', 'css', 'sql', 'json'];

export default function SendPage() {
  const [contentType, setContentType] = useState('TEXT');
  const [textContent, setTextContent] = useState('');
  const [codeLanguage, setCodeLanguage] = useState('java');
  const [files, setFiles] = useState([]);
  const [password, setPassword] = useState('');
  const [oneTimeView, setOneTimeView] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [pasteToast, setPasteToast] = useState('');
  const [recentCodes, setRecentCodes] = useState(() => getRecentCodes());

  const isFileTab = contentType === 'IMAGE' || contentType === 'FILE';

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
        setPasteToast(`Attached ${pastedImages.length} pasted screenshot${pastedImages.length > 1 ? 's' : ''}`);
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

    setLoading(true);
    try {
      const payload = {
        contentType,
        textContent: textContent.trim() || null,
        codeLanguage: contentType === 'CODE' ? codeLanguage : null,
        password: password.trim() || null,
        oneTimeView,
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

  const handleReset = () => {
    setResult(null);
    setTextContent('');
    setFiles([]);
    setPassword('');
    setOneTimeView(false);
    setError('');
  };

  if (result) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-8 text-center shadow-xl">
          <p className="text-sm font-medium text-emerald-400">Share Created</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Your 4-Digit Code</h2>

          <div className="mt-5 flex items-center justify-center gap-3">
            <span className="rounded-xl border border-zinc-700 bg-zinc-950 px-6 py-3 font-mono text-4xl font-bold tracking-[0.25em] text-indigo-400">
              {result.shareCode}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="flex h-14 w-14 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-800 text-zinc-200 transition hover:bg-zinc-700"
              title="Copy code"
            >
              {copied ? <Check className="h-5 w-5 text-emerald-400" /> : <Copy className="h-5 w-5" />}
            </button>
          </div>

          {/* QR Code Handoff */}
          <div className="mt-6 flex flex-col items-center">
            <div className="rounded-2xl bg-white p-3 shadow-md">
              <QRCodeSVG
                value={shareUrl}
                size={156}
                bgColor="#ffffff"
                fgColor="#09090b"
                marginSize={1}
              />
            </div>
            <p className="mt-2 text-xs text-zinc-400">Scan on your phone to open instantly</p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-400">
            <span className="rounded-full bg-zinc-800 px-3 py-1">Expires in 24h</span>
            {result.passwordProtected && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-amber-300">
                <Lock className="h-3 w-3" /> Password protected
              </span>
            )}
            {result.oneTimeView && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-3 py-1 text-rose-300">
                <Flame className="h-3 w-3" /> One-time view
              </span>
            )}
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Link2 className="h-3.5 w-3.5" />}
              {copiedLink ? 'Link Copied' : 'Copy Link'}
            </button>
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <Share2 className="h-3.5 w-3.5" /> Share on WhatsApp
            </button>
          </div>

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to={`/receive/${result.shareCode}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500"
            >
              Open Receive View <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-zinc-700 bg-zinc-800 px-5 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-700"
            >
              Send Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Send Ephemerally</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Share text, code, images, or files. Press <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-xs text-zinc-300">Ctrl+V</kbd> anytime to paste a screenshot.
          </p>
        </div>
        {pasteToast && (
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
            {pasteToast}
          </span>
        )}
      </div>

      {/* Type Tabs */}
      <div className="mb-5 grid grid-cols-4 gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-1.5">
        {CONTENT_TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setContentType(id);
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium transition ${
              contentType === id
                ? 'bg-indigo-600 text-white shadow'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6"
      >
        {contentType === 'CODE' && (
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-zinc-300">Language</label>
            <select
              value={codeLanguage}
              onChange={(e) => setCodeLanguage(e.target.value)}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-200 focus:border-indigo-500 focus:outline-none"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        )}

        {isFileTab ? (
          <div className="space-y-3">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-700 bg-zinc-950/60 px-4 py-10 text-center transition hover:border-indigo-500/70">
              <UploadCloud className="h-8 w-8 text-indigo-400" />
              <span className="mt-2 text-sm font-medium text-zinc-200">
                Click to select {contentType === 'IMAGE' ? 'images or press Ctrl+V' : 'files'}
              </span>
              <span className="mt-1 text-xs text-zinc-500">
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
                    className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                  >
                    <span className="truncate text-zinc-200">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      className="ml-2 text-zinc-500 hover:text-rose-400"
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
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        ) : (
          <textarea
            rows={contentType === 'CODE' ? 10 : 7}
            spellCheck={contentType !== 'CODE'}
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            placeholder={
              contentType === 'CODE' ? 'Paste your code snippet here...' : 'Type or paste text to share...'
            }
            className={`w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none ${
              contentType === 'CODE' ? 'font-mono' : ''
            }`}
          />
        )}

        {/* Security Options */}
        <div className="grid gap-4 border-t border-zinc-800 pt-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-400">
              <Lock className="h-3.5 w-3.5" /> Password (optional)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Leave blank for none"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2">
              <span className="flex items-center gap-1.5 text-sm text-zinc-300">
                <Flame className="h-4 w-4 text-rose-400" /> One-time view
              </span>
              <input
                type="checkbox"
                checked={oneTimeView}
                onChange={(e) => setOneTimeView(e.target.checked)}
                className="h-4 w-4 rounded accent-indigo-600"
              />
            </label>
          </div>
        </div>

        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Generating Code...' : 'Generate 4-Digit Share Code'}
        </button>
      </form>

      {/* Private Local Recent Codes Bar */}
      {recentCodes.length > 0 && (
        <div className="mt-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
              <History className="h-3.5 w-3.5" /> My Recent Codes (this browser)
            </span>
            <button
              type="button"
              onClick={handleWipeHistory}
              className="inline-flex items-center gap-1 text-xs text-zinc-500 transition hover:text-rose-400"
            >
              <Trash2 className="h-3 w-3" /> Wipe History
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentCodes.map((item) => (
              <Link
                key={item.shareCode}
                to={`/receive/${item.shareCode}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs transition hover:border-indigo-500/60"
              >
                <span className="font-mono font-semibold text-indigo-400">{item.shareCode}</span>
                <span className="text-zinc-500">{item.contentType}</span>
                {item.oneTimeView && <Flame className="h-3 w-3 text-rose-400" />}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}