import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Send,
  Download,
  Clipboard,
  MessageSquare,
  QrCode,
  Code2,
  Clock,
  ShieldCheck,
  Zap,
  ArrowRight,
  Search,
  Sparkles,
} from 'lucide-react';

const card =
  'rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 dark:border-slate-800 dark:bg-slate-900';
const muted = 'text-slate-500 dark:text-slate-400';
const heading = 'font-bold tracking-tight text-slate-900 dark:text-white';

const STEPS = [
  {
    step: '01',
    title: 'Drop anything',
    desc: 'Paste text, Markdown/math notes, code, or a Ctrl+V screenshot — or pick files up to 10 MB.',
    icon: Send,
  },
  {
    step: '02',
    title: 'Get a code or alias',
    desc: 'Use a fast 4-digit code or a custom alias like JAVA-1, plus direct link, WhatsApp, or QR code.',
    icon: QrCode,
  },
  {
    step: '03',
    title: 'Auto-deleted on schedule',
    desc: 'Choose 15 min, 1 hour, 24 hours, or one-time view with zero login required.',
    icon: Clock,
  },
];

const FEATURES = [
  {
    title: 'Instant Text, Code & Files',
    desc: 'Share assignments, Markdown/LaTeX notes, images, and PDFs with optional password protection.',
    icon: Zap,
    to: '/send',
    accent: 'bg-violet-600/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
  },
  {
    title: 'QR Code Handoff',
    desc: 'Scan straight from a computer lab monitor to open on your phone in seconds.',
    icon: QrCode,
    to: '/send',
    accent: 'bg-sky-500/10 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400',
  },
  {
    title: 'Syntax Highlighting',
    desc: 'Color-coded code viewer with line numbers and one-click .java / .py download.',
    icon: Code2,
    to: '/receive',
    accent: 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
  },
  {
    title: 'Live Clipboard Sync',
    desc: 'Join the same 4-digit room on two devices and watch text mirror in real time.',
    icon: Clipboard,
    to: '/clipboard',
    accent: 'bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400',
  },
  {
    title: 'Ephemeral Room Chat',
    desc: 'In-memory room chat that vanishes when you leave — nothing stored in the database.',
    icon: MessageSquare,
    to: '/chat',
    accent: 'bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400',
  },
  {
    title: 'Zero Login & Private',
    desc: 'No accounts, no emails, and a one-click browser history wipe for shared PCs.',
    icon: ShieldCheck,
    to: '/send',
    accent: 'bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400',
  },
];

export default function HomePage() {
  const [quickCode, setQuickCode] = useState('');
  const navigate = useNavigate();

  const handleQuickReceive = (e) => {
    e.preventDefault();
    const cleaned = quickCode.trim().toUpperCase();
    if (cleaned.length < 3) return;
    navigate(`/receive/${cleaned}`);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:py-20">
      {/* Hero Section */}
      <section className="animate-fade-up text-center">
        <div className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-violet-500/25 bg-violet-500/10 px-3.5 py-1 text-xs font-semibold text-violet-700 dark:text-violet-300">
          <Sparkles className="h-3.5 w-3.5" /> Zero login • 15m, 1h, or 24h auto-delete
        </div>

        <h1 className={`mx-auto max-w-3xl text-4xl leading-tight sm:text-6xl ${heading}`}>
          Share anything in seconds with a{' '}
          <span className="bg-gradient-to-r from-violet-600 to-indigo-500 bg-clip-text text-transparent dark:from-violet-400 dark:to-indigo-400">
            short code
          </span>
        </h1>

        <p className={`mx-auto mt-5 max-w-2xl text-base sm:text-lg ${muted}`}>
          Built for students and developers moving code, screenshots, notes, and files between
          shared lab computers and phones — no accounts, no cables, no clutter.
        </p>

        {/* Primary CTAs */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/send"
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:-translate-y-0.5 hover:bg-violet-500"
          >
            <Send className="h-4 w-4" /> Start Sharing
          </Link>
          <Link
            to="/receive"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-violet-400 hover:text-violet-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-violet-500 dark:hover:text-violet-400"
          >
            <Download className="h-4 w-4" /> Receive Share
          </Link>
        </div>

        {/* Quick Code / Alias Receive Bar */}
        <form
          onSubmit={handleQuickReceive}
          className={`${card} mx-auto mt-8 flex max-w-sm items-center gap-2 p-2`}
        >
          <Search className="ml-2 h-4 w-4 shrink-0 text-slate-400" />
          <input
            type="text"
            maxLength={16}
            value={quickCode}
            onChange={(e) =>
              setQuickCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))
            }
            placeholder="Have a code or alias?"
            className="w-full bg-transparent py-1.5 font-mono text-sm uppercase tracking-[0.15em] text-slate-900 placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={quickCode.trim().length < 3}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Open <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>
      </section>

      {/* How It Works */}
      <section className="mt-20">
        <div className="mb-8 text-center">
          <h2 className={`text-2xl sm:text-3xl ${heading}`}>How it works</h2>
          <p className={`mt-1 text-sm ${muted}`}>Three quick steps from device A to device B.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {STEPS.map(({ step, title, desc, icon: Icon }) => (
            <div key={step} className={`${card} p-6 hover:-translate-y-1 hover:border-violet-400/60`}>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-mono text-xs font-bold text-slate-300 dark:text-slate-700">
                  {step}
                </span>
              </div>
              <h3 className={`text-base ${heading}`}>{title}</h3>
              <p className={`mt-1.5 text-sm leading-relaxed ${muted}`}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section className="mt-20">
        <div className="mb-8 text-center">
          <h2 className={`text-2xl sm:text-3xl ${heading}`}>Everything you need, nothing extra</h2>
          <p className={`mt-1 text-sm ${muted}`}>
            Fast ephemeral tools built on Spring Boot, PostgreSQL, Cloudinary, and WebSockets.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ title, desc, icon: Icon, to, accent }) => (
            <Link
              key={title}
              to={to}
              className={`${card} group p-6 hover:-translate-y-1 hover:border-violet-400/60`}
            >
              <div
                className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${accent}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <h3 className={`text-base ${heading}`}>{title}</h3>
              <p className={`mt-1.5 text-sm leading-relaxed ${muted}`}>{desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Bottom Footer */}
      <footer className="mt-20 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-8 text-xs text-slate-500 sm:flex-row dark:border-slate-800 dark:text-slate-400">
        <span>DriftShare — Fast, ephemeral sharing with zero login.</span>
        <div className="flex items-center gap-4">
          <Link to="/send" className="transition hover:text-violet-600 dark:hover:text-violet-400">
            Send
          </Link>
          <Link to="/receive" className="transition hover:text-violet-600 dark:hover:text-violet-400">
            Receive
          </Link>
          <Link
            to="/clipboard"
            className="transition hover:text-violet-600 dark:hover:text-violet-400"
          >
            Clipboard
          </Link>
          <Link to="/chat" className="transition hover:text-violet-600 dark:hover:text-violet-400">
            Chat
          </Link>
        </div>
      </footer>
    </div>
  );
}