import { useEffect, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import {
  PenTool,
  Eraser,
  Trash2,
  Download,
  LogOut,
  Wifi,
  WifiOff,
  Users,
} from 'lucide-react';
import { API_BASE_URL } from '../api/shareApi';

const COLORS = ['#7c3aed', '#0f172a', '#ef4444', '#0284c7', '#16a34a', '#ea580c'];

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

export default function BoardPage() {
  const [roomInput, setRoomInput] = useState('');
  const [activeRoom, setActiveRoom] = useState('');
  const [connected, setConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);

  const [color, setColor] = useState('#7c3aed');
  const [brushSize, setBrushSize] = useState(4);
  const [isEraser, setIsEraser] = useState(false);

  const canvasRef = useRef(null);
  const clientRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const senderIdRef = useRef(`board-${Math.random().toString(36).slice(2, 10)}`);

  const joinRoom = (e) => {
    e.preventDefault();
    const code = roomInput.trim();
    if (code.length < 4) return;
    setActiveRoom(code);
  };

  const leaveRoom = () => {
    if (clientRef.current?.connected && activeRoom) {
      clientRef.current.publish({
        destination: `/app/presence/board/${activeRoom}`,
        body: JSON.stringify({
          type: 'LEAVE',
          user: 'Artist',
          senderId: senderIdRef.current,
        }),
      });
    }
    if (clientRef.current) {
      clientRef.current.deactivate();
      clientRef.current = null;
    }
    setActiveRoom('');
    setConnected(false);
    setOnlineCount(0);
  };

  const drawSegment = (x0, y0, x1, y1, strokeColor, size) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.closePath();
  };

  const clearCanvasLocal = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  useEffect(() => {
    if (!activeRoom) return;
    clearCanvasLocal();

    let cancelled = false;
    const client = new Client({
      webSocketFactory: () => new SockJS(`${API_BASE_URL}/ws`),
      reconnectDelay: 3000,
      onConnect: () => {
        if (cancelled) return;
        setConnected(true);

        client.subscribe(`/topic/board/${activeRoom}`, (frame) => {
          const data = JSON.parse(frame.body);
          if (data.senderId === senderIdRef.current) return;
          if (data.type === 'CLEAR') {
            clearCanvasLocal();
          } else if (data.type === 'DRAW') {
            const canvas = canvasRef.current;
            if (!canvas) return;
            drawSegment(
              data.x0 * canvas.width,
              data.y0 * canvas.height,
              data.x1 * canvas.width,
              data.y1 * canvas.height,
              data.color,
              data.size
            );
          }
        });

        client.subscribe(`/topic/presence/board/${activeRoom}`, (frame) => {
          const data = JSON.parse(frame.body);
          if (data.type === 'COUNT') {
            setOnlineCount(data.count ?? 0);
          }
        });

        client.publish({
          destination: `/app/presence/board/${activeRoom}`,
          body: JSON.stringify({
            type: 'JOIN',
            user: 'Artist',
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
      if (client.connected) {
        client.publish({
          destination: `/app/presence/board/${activeRoom}`,
          body: JSON.stringify({
            type: 'LEAVE',
            user: 'Artist',
            senderId: senderIdRef.current,
          }),
        });
      }
      client.deactivate();
      clientRef.current = null;
    };
  }, [activeRoom]);

  const getPointerPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPointRef.current = getPointerPos(e);
  };

  const handlePointerMove = (e) => {
    if (!drawingRef.current || !lastPointRef.current) return;
    const canvas = canvasRef.current;
    const next = getPointerPos(e);
    const prev = lastPointRef.current;
    const activeColor = isEraser ? '#ffffff' : color;
    const activeSize = isEraser ? brushSize * 3 : brushSize;

    drawSegment(prev.x, prev.y, next.x, next.y, activeColor, activeSize);

    if (clientRef.current?.connected) {
      clientRef.current.publish({
        destination: `/app/board/${activeRoom}`,
        body: JSON.stringify({
          type: 'DRAW',
          x0: prev.x / canvas.width,
          y0: prev.y / canvas.height,
          x1: next.x / canvas.width,
          y1: next.y / canvas.height,
          color: activeColor,
          size: activeSize,
          senderId: senderIdRef.current,
        }),
      });
    }

    lastPointRef.current = next;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleClearAll = () => {
    clearCanvasLocal();
    if (clientRef.current?.connected) {
      clientRef.current.publish({
        destination: `/app/board/${activeRoom}`,
        body: JSON.stringify({
          type: 'CLEAR',
          senderId: senderIdRef.current,
        }),
      });
    }
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `driftshare-board-${activeRoom}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  if (!activeRoom) {
    return (
      <div className="animate-fade-up mx-auto max-w-md px-4 py-16">
        <div className={`${card} p-8 text-center`}>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400">
            <PenTool className="h-6 w-6" />
          </div>
          <h1 className={`text-2xl ${heading}`}>Shared Whiteboard</h1>
          <p className={`mt-1 text-sm ${muted}`}>
            Sketch diagrams, flowcharts, or math steps live together using a 4-digit room code.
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
              Join Whiteboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-pop-in mx-auto max-w-5xl px-4 py-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className={`text-lg ${heading}`}>
            Board <span className="font-mono text-violet-600 dark:text-violet-400">{activeRoom}</span>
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

      {/* Toolbar */}
      <div className={`${card} mb-3 flex flex-wrap items-center justify-between gap-3 p-3`}>
        <div className="flex flex-wrap items-center gap-2">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setColor(c);
                setIsEraser(false);
              }}
              aria-label={`Color ${c}`}
              className={`h-7 w-7 rounded-full border-2 transition ${
                !isEraser && color === c
                  ? 'scale-110 border-violet-500 ring-2 ring-violet-500/30'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}

          <span className="mx-1 h-6 w-px bg-slate-200 dark:bg-slate-700" />

          <button
            type="button"
            onClick={() => setIsEraser((prev) => !prev)}
            className={`${secondary} ${
              isEraser ? 'border-violet-500! bg-violet-600! text-white!' : ''
            }`}
          >
            <Eraser className="h-3.5 w-3.5" /> Eraser
          </button>

          <label className={`ml-1 flex items-center gap-2 text-xs ${muted}`}>
            Size
            <input
              type="range"
              min="2"
              max="14"
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="w-20 accent-violet-600"
            />
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={handleDownload} className={secondary}>
            <Download className="h-3.5 w-3.5" /> Save PNG
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className={`${card} overflow-hidden p-2`}>
        <canvas
          ref={canvasRef}
          width={1200}
          height={640}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="h-[60vh] w-full cursor-crosshair touch-none rounded-xl bg-white"
        />
      </div>
    </div>
  );
}