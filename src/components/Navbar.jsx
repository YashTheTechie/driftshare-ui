import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Send, Download, Clipboard, MessageSquare, PenTool, Zap, Sun, Moon } from 'lucide-react';
import { useTheme } from '../utils/useTheme';

const navItems = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/send', label: 'Send', icon: Send },
  { to: '/receive', label: 'Receive', icon: Download },
  { to: '/clipboard', label: 'Clipboard', icon: Clipboard },
  { to: '/chat', label: 'Chat', icon: MessageSquare },
  { to: '/board', label: 'Board', icon: PenTool },
];

export default function Navbar() {
  const { isDark, toggleTheme } = useTheme();
  const { pathname } = useLocation();

  const itemRefs = useRef([]);
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, opacity: 0 });

  const activeIndex = navItems.findIndex((item) =>
    item.to === '/' ? pathname === '/' : pathname.startsWith(item.to)
  );

  useEffect(() => {
    const updatePill = () => {
      const el = itemRefs.current[activeIndex];
      if (!el) {
        setPillStyle((prev) => ({ ...prev, opacity: 0 }));
        return;
      }
      setPillStyle({
        left: el.offsetLeft,
        width: el.offsetWidth,
        opacity: 1,
      });
    };

    updatePill();
    window.addEventListener('resize', updatePill);
    return () => window.removeEventListener('resize', updatePill);
  }, [activeIndex, pathname]);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/80 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/80">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        {/* Brand */}
        <NavLink
          to="/"
          className="group flex items-center gap-2 font-bold tracking-tight text-slate-900 dark:text-white"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600/10 text-violet-600 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 dark:bg-violet-500/20 dark:text-violet-400">
            <Zap className="h-4 w-4" />
          </div>
          <span className="text-lg">DriftShare</span>
        </NavLink>

        {/* Pill Navigation with Sliding Active Highlight */}
        <nav className="relative flex items-center gap-1 rounded-2xl bg-slate-100/90 p-1 dark:bg-zinc-900/90">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 rounded-xl bg-white shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-zinc-800"
            style={{
              transform: `translateX(${pillStyle.left}px)`,
              width: `${pillStyle.width}px`,
              opacity: pillStyle.opacity,
            }}
          />

          {navItems.map(({ to, label, icon: Icon }, idx) => {
            const isActive = idx === activeIndex;
            return (
              <NavLink
                key={to}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                to={to}
                end={to === '/'}
                className={`relative z-10 flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors duration-200 sm:px-3.5 ${
                  isActive
                    ? 'text-violet-600 dark:text-violet-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-600 transition-transform duration-200 hover:scale-105 hover:border-violet-400 hover:text-violet-600 active:scale-95 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-violet-500 dark:hover:text-violet-400"
        >
          <Sun
            className={`absolute h-4 w-4 transition-all duration-300 ${
              isDark ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-0 opacity-0'
            }`}
          />
          <Moon
            className={`absolute h-4 w-4 transition-all duration-300 ${
              isDark ? '-rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'
            }`}
          />
        </button>
      </div>
    </header>
  );
}