import { useEffect, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { MessageSquare, Send, LogOut, Wifi, WifiOff } from 'lucide-react';
import { API_BASE_URL } from '../api/shareApi';

export default function ChatPage() {
  const [roomInput, setRoomInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [activeRoom, setActiveRoom] = useState('');
  const [username, setUsername] = useState('');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [connected, setConnected] = useState(false);

  const clientRef = useRef(null);
  const bottomRef = useRef(null);

  const joinRoom = (e) => {
    e.preventDefault();
    const code = roomInput.trim();
    if (code.length < 4) return;
    setUsername(nameInput.trim() || `Guest-${Math.floor(100 + Math.random() * 900)}`);
    setActiveRoom(code);
  };

  const leaveRoom = () => {
    if (clientRef.current) {
      clientRef.current.deactivate();
      clientRef.current = null;
    }
    setActiveRoom('');
    setMessages([]);
    setText('');
    setConnected(false);
  };

  useEffect(() => {
    if (!activeRoom) return;

    let cancelled = false;
    const client = new Client({
      webSocketFactory: () => new SockJS(`${API_BASE_URL}/ws`),
      reconnectDelay: 3000,
      onConnect: () => {
        if (cancelled) return;
        setConnected(true);
        client.subscribe(`/topic/chat/${activeRoom}`, (frame) => {
          const msg = JSON.parse(frame.body);
          setMessages((prev) => [...prev, msg]);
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

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || !clientRef.current?.connected) return;

    clientRef.current.publish({
      destination: `/app/chat/${activeRoom}`,
      body: JSON.stringify({
        roomCode: activeRoom,
        sender: username,
        text: clean,
        timestamp: Date.now(),
      }),
    });
    setText('');
  };

  if (!activeRoom) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600/15 text-indigo-400">
            <MessageSquare className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-white">Ephemeral Chat</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Messages exist only in memory while connected — nothing is saved to the database.
          </p>

          <form onSubmit={joinRoom} className="mt-6 space-y-3 text-left">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Display name (optional)"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="text"
              maxLength={4}
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value.replace(/\D/g, ''))}
              placeholder="4-digit room code"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-center font-mono text-2xl tracking-[0.25em] text-white placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={roomInput.length < 4}
              className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Join Chat Room
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-2xl flex-col px-4 py-6">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-white">
            Room <span className="font-mono text-indigo-400">{activeRoom}</span>
          </h1>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              connected
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-zinc-800 text-zinc-400'
            }`}
          >
            {connected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {connected ? 'Live' : 'Connecting...'}
          </span>
        </div>

        <button
          type="button"
          onClick={leaveRoom}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-300"
        >
          <LogOut className="h-3.5 w-3.5" /> Leave
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
        {messages.length === 0 ? (
          <p className="py-12 text-center text-sm text-zinc-500">
            No messages yet. Say hello to start the session.
          </p>
        ) : (
          messages.map((msg, i) => {
            const isSelf = msg.sender === username;
            return (
              <div
                key={`${msg.timestamp}-${i}`}
                className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
              >
                <span className="mb-1 text-xs text-zinc-500">
                  {isSelf ? 'You' : msg.sender}
                </span>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                    isSelf
                      ? 'bg-indigo-600 text-white'
                      : 'border border-zinc-800 bg-zinc-950 text-zinc-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} className="mt-3 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!connected || !text.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Send className="h-4 w-4" /> Send
        </button>
      </form>
    </div>
  );
}