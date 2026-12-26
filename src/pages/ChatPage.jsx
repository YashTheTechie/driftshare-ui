import { useEffect, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { MessageSquare, Send, LogOut, Wifi, WifiOff, Users } from 'lucide-react';
import { API_BASE_URL } from '../api/shareApi';

// Shared styles matching SendPage, ReceivePage, and ClipboardPage
const card =
  'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900';
const field =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:border-violet-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500';
const primary =
  'inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-600 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:-translate-y-0.5 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60';
const muted = 'text-slate-500 dark:text-slate-400';
const heading = 'font-bold tracking-tight text-slate-900 dark:text-white';

export default function ChatPage() {
  const [roomInput, setRoomInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [activeRoom, setActiveRoom] = useState('');
  const [username, setUsername] = useState('');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [connected, setConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const [typingUsers, setTypingUsers] = useState({});

  const clientRef = useRef(null);
  const bottomRef = useRef(null);
  const senderIdRef = useRef(`chat-${Math.random().toString(36).slice(2, 10)}`);
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  const publishTyping = (typing) => {
    if (!clientRef.current?.connected || !activeRoom) return;
    if (isTypingRef.current === typing) return;
    isTypingRef.current = typing;
    clientRef.current.publish({
      destination: `/app/presence/chat/${activeRoom}`,
      body: JSON.stringify({
        type: 'TYPING',
        user: username,
        senderId: senderIdRef.current,
        typing,
      }),
    });
  };

  const joinRoom = (e) => {
    e.preventDefault();
    const code = roomInput.trim();
    if (code.length < 4) return;
    setUsername(nameInput.trim() || `Guest-${Math.floor(100 + Math.random() * 900)}`);
    setActiveRoom(code);
  };

  const leaveRoom = () => {
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (clientRef.current?.connected && activeRoom) {
      publishTyping(false);
      clientRef.current.publish({
        destination: `/app/presence/chat/${activeRoom}`,
        body: JSON.stringify({
          type: 'LEAVE',
          user: username,
          senderId: senderIdRef.current,
        }),
      });
    }
    if (clientRef.current) {
      clientRef.current.deactivate();
      clientRef.current = null;
    }
    setActiveRoom('');
    setMessages([]);
    setText('');
    setConnected(false);
    setOnlineCount(0);
    setTypingUsers({});
    isTypingRef.current = false;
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

        client.subscribe(`/topic/presence/chat/${activeRoom}`, (frame) => {
          const data = JSON.parse(frame.body);
          if (data.type === 'COUNT') {
            setOnlineCount(data.count ?? 0);
          } else if (data.type === 'TYPING' && data.senderId !== senderIdRef.current) {
            setTypingUsers((prev) => {
              const next = { ...prev };
              if (data.typing) {
                next[data.senderId] = data.user || 'Someone';
              } else {
                delete next[data.senderId];
              }
              return next;
            });
          }
        });

        client.publish({
          destination: `/app/presence/chat/${activeRoom}`,
          body: JSON.stringify({
            type: 'JOIN',
            user: username,
            senderId: senderIdRef.current,
          }),
        });
      },
      onDisconnect: () => setConnected(false),
      onWebSocketClose: () => setConnected(false),
    });

    client.activate();
    clientRef.current = client;

    return () => {
      cancelled = true;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (client.connected) {
        client.publish({
          destination: `/app/presence/chat/${activeRoom}`,
          body: JSON.stringify({
            type: 'LEAVE',
            user: username,
            senderId: senderIdRef.current,
          }),
        });
      }
      client.deactivate();
      clientRef.current = null;
    };
  }, [activeRoom, username]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleInputChange = (e) => {
    const value = e.target.value;
    setText(value);

    if (value.trim()) {
      publishTyping(true);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        publishTyping(false);
      }, 1500);
    } else {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      publishTyping(false);
    }
  };

  const sendMessage = (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || !clientRef.current?.connected) return;

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    publishTyping(false);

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

  const typingNames = Object.values(typingUsers);
  const typingLabel =
    typingNames.length === 1
      ? `${typingNames[0]} is typing...`
      : typingNames.length > 1
        ? `${typingNames.slice(0, 2).join(', ')} are typing...`
        : '';

  if (!activeRoom) {
    return (
      <div className="animate-fade-up mx-auto max-w-md px-4 py-16">
        <div className={`${card} p-8 text-center`}>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400">
            <MessageSquare className="h-6 w-6" />
          </div>
          <h1 className={`text-2xl ${heading}`}>Ephemeral Chat</h1>
          <p className={`mt-1 text-sm ${muted}`}>
            Messages exist only in memory while connected — nothing is saved to the database.
          </p>

          <form onSubmit={joinRoom} className="mt-6 space-y-3 text-left">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Display name (optional)"
              className={`${field} py-2.5!`}
            />
            <input
              type="text"
              maxLength={4}
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value.replace(/\D/g, ''))}
              placeholder="4-digit room code"
              className={`${field} text-center font-mono text-2xl tracking-[0.25em] placeholder:font-sans placeholder:text-sm placeholder:tracking-normal`}
            />
            <button type="submit" disabled={roomInput.length < 4} className={`${primary} w-full py-3`}>
              Join Chat Room
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-pop-in mx-auto flex h-[calc(100vh-4.5rem)] max-w-2xl flex-col px-4 py-6">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className={`text-lg ${heading}`}>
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
          {connected && (
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2.5 py-0.5 text-xs font-medium text-violet-700 dark:text-violet-300">
              <Users className="h-3 w-3" /> {onlineCount} online
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={leaveRoom}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:-translate-y-0.5 hover:border-rose-500/40 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-rose-300"
        >
          <LogOut className="h-3.5 w-3.5" /> Leave
        </button>
      </div>

      <div className={`${card} flex-1 space-y-3 overflow-y-auto p-4`}>
        {messages.length === 0 ? (
          <p className={`py-12 text-center text-sm ${muted}`}>
            No messages yet. Say hello to start the session.
          </p>
        ) : (
          messages.map((msg, i) => {
            const isSelf = msg.sender === username;
            return (
              <div
                key={`${msg.timestamp}-${i}`}
                className={`animate-fade-up flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
              >
                <span className={`mb-1 text-xs ${muted}`}>
                  {isSelf ? 'You' : msg.sender}
                </span>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm shadow-sm ${
                    isSelf
                      ? 'bg-violet-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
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

      <div className="mt-1.5 h-5 px-1">
        {typingLabel && (
          <p className="animate-fade-up text-xs italic text-violet-600 dark:text-violet-400">
            {typingLabel}
          </p>
        )}
      </div>

      <form onSubmit={sendMessage} className="mt-1 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={handleInputChange}
          placeholder="Type a message..."
          className={`${card} flex-1 px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:border-violet-500 focus:outline-none dark:text-slate-100 dark:placeholder-slate-500`}
        />
        <button
          type="submit"
          disabled={!connected || !text.trim()}
          className={`${primary} shrink-0 px-5 py-3`}
        >
          <Send className="h-4 w-4" /> Send
        </button>
      </form>
    </div>
  );
}