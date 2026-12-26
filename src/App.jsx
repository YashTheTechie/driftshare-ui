import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import SendPage from './pages/SendPage';
import ReceivePage from './pages/ReceivePage';
import ClipboardPage from './pages/ClipboardPage';
import ChatPage from './pages/ChatPage';
import BoardPage from './pages/BoardPage';

function AnimatedRoutes() {
  const location = useLocation();
  const routeKey = location.pathname.startsWith('/receive') ? '/receive' : location.pathname;

  return (
    <main key={routeKey} className="animate-fade-up">
      <Routes location={location}>
        <Route path="/" element={<HomePage />} />
        <Route path="/send" element={<SendPage />} />
        <Route path="/receive" element={<ReceivePage />} />
        <Route path="/receive/:code" element={<ReceivePage />} />
        <Route path="/clipboard" element={<ClipboardPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/board" element={<BoardPage />} />
      </Routes>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="relative min-h-screen overflow-x-clip bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
        {/* Subtle ambient background glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[420px] bg-gradient-to-b from-violet-200/45 via-indigo-100/20 to-transparent dark:from-violet-950/35 dark:via-indigo-950/15 dark:to-transparent"
        />

        <div className="relative z-10">
          <Navbar />
          <AnimatedRoutes />
        </div>
      </div>
    </BrowserRouter>
  );
}