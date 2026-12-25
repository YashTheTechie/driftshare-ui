import { useEffect, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { Clipboard, Copy, Check, LogOut, Wifi, WifiOff } from 'lucide-react';
import { API_BASE_URL, getClipboardState } from '../api/shareApi';

// Shared styles matching SendPage and ReceivePage
const card =
  'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900';
const field =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:border-violet-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500';
const secondary =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:-translate-y-0.5 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700';
const primary =
  'w-full rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:-translate-y-0.5 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60';
const muted = 'text-slate-500 dark:text-slate-400';
const heading = 'font-bold tracking-tight text-slate-900 dark:text-white';

export default function ClipboardPage() {
  const [roomInput, setRoomInput] = useState('');
  const [activeRoom, setActiveRoom] = useState('');
  const [content, setContent] = useState('');
  const [connected, setConnected] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lastSynced, setLastSynced] = useState(null);

  const clientRef = useRef(null);
  const senderIdRef = useRef(`user-${Math.random().toString(36).slice(2, 10)}`);

  const joinRoom = (e) => {
    e.preventDefault();
    const code = roomInput.trim();
    if (code.length < 4) return;
    setActiveRoom(code);
  };

  const leaveRoom = () => {
    if (clientRef.current) {
      clientRef.current.deactivate();
      clientRef.current = null;
    }
    setActiveRoom('');
    setContent('');
    setConnected(false);
    setLastSynced(null);
  };

  useEffect(() => {
    if (!activeRoom) return;

    let cancelled = false;

    // Fetch existing room text if someone already typed in it
    getClipboardState(activeRoom)
      .then((data) => {
        if (!cancelled && data?.content) {
          setContent(data.content);
        }
      })
      .catch(() => {});

    const client = new Client({
      webSocketFactory: () => new SockJS(`${API_BASE_URL}/ws`),
      reconnectDelay: 3000,
      onConnect: () => {
        if (cancelled) return;
        setConnected(true);
        client.subscribe(`/topic/clipboard/${activeRoom}`, (frame) => {
          const msg = JSON.parse(frame.body);
          if (msg.senderId === senderIdRef.current) return;
          setContent(msg.content ?? '');
          setLastSynced(new Date().toLocaleTimeString());
        });
      },
      onDisconnect: () => setConnected(false),
      onWebSocketClose: () => setConnected(false),
    });

    client.activate();
    clientRef.current = client;

    return () => {
      cancelled = true;
      client.deactivate();
      clientRef.current = null;
    };
  }, [activeRoom]);

  const handleChange = (e) => {
    const next = e.target.value;
    setContent(next);

    if (clientRef.current?.connected) {
      clientRef.current.publish({
        destination: `/app/clipboard/${activeRoom}`,
        body: JSON.stringify({
          roomCode: activeRoom,
          content: next,
          senderId: senderIdRef.current,
          timestamp: Date.now(),
        }),
      });
      setLastSynced(new Date().toLocaleTimeString());
    }
  };

  const handleCopy = async () => {
    if (!content) return;
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (!activeRoom) {
    return (
      <div className="animate-fade-up mx-auto max-w-md px-4 py-16">
        <div className={`${card} p-8 text-center`}>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400">
            <Clipboard className="h-6 w-6" />
          </div>
          <h1 className={`text-2xl ${heading}`}>Live Clipboard Sync</h1>
          <p className={`mt-1 text-sm ${muted}`}>
            Enter the same 4-digit room code on two devices to sync text in real time.
          </p>

          <form onSubmit={joinRoom} className="mt-6 space-y-3">
            <input
              type="text"
              maxLength={4}
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value.replace(/\D/g, ''))}
              placeholder="4-digit room code"
              className={`${field} text-center font-mono text-2xl tracking-[0.25em] placeholder:font-sans placeholder:text-sm placeholder:tracking-normal`}
            />
            <button type="submit" disabled={roomInput.length < 4} className={primary}>
              Join Clipboard Room
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-pop-in mx-auto max-w-3xl px-4 py-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className={`text-xl ${heading}`}>
            Room <span className="font-mono text-violet-600 dark:text-violet-400">{activeRoom}</span>
          </h1>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              connected
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {connected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {connected ? 'Live' : 'Connecting...'}
          </span>
          {lastSynced && <span className={`text-xs ${muted}`}>Synced {lastSynced}</span>}
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={handleCopy} className={secondary}>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={leaveRoom}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:-translate-y-0.5 hover:border-rose-500/40 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-rose-300"
          >
            <LogOut className="h-3.5 w-3.5" /> Leave
          </button>
        </div>
      </div>

      <textarea
        rows={14}
        spellCheck={false}
        value={content}
        onChange={handleChange}
        placeholder="Start typing or paste anything here — it syncs instantly with everyone in this room..."
        className={`${card} w-full p-5 font-mono text-sm text-slate-900 placeholder-slate-400 focus:border-violet-500 focus:outline-none dark:text-slate-100 dark:placeholder-slate-500`}
      />
    </div>
  );
}