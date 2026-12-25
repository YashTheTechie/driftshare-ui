import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import SendPage from './pages/SendPage';
import ReceivePage from './pages/ReceivePage';
import ClipboardPage from './pages/ClipboardPage';
import ChatPage from './pages/ChatPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-zinc-950 text-zinc-100">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<SendPage />} />
            <Route path="/receive" element={<ReceivePage />} />
            <Route path="/receive/:code" element={<ReceivePage />} />
            <Route path="/clipboard" element={<ClipboardPage />} />
            <Route path="/chat" element={<ChatPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}