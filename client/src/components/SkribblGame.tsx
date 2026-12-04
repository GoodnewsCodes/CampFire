import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Eraser,
  Paintbrush,
  RotateCcw,
  Send,
  Trash2,
  CheckCircle2,
  ArrowLeft,
  Clock,
} from 'lucide-react';
import {
  RoomPlayer,
  SkribblChatMessage,
  SkribblRevealPayload,
  SkribblStatePayload,
  SkribblStrokeSegment,
  SkribblWordChoice,
} from '../types';
import { GameBackgroundParticles } from './GameIllustrations';
import { fireRoundWinConfetti } from '../confetti';
import { LeaveGameModal } from './LeaveGameModal';
import { InAppKeyboard } from './InAppKeyboard';
import { playWin, useCountdownAudio } from '../sound';
import { SoundToggleButton } from './SoundToggleButton';

interface Props {
  state: SkribblStatePayload;
  wordChoices: SkribblWordChoice[];
  secretWord: { word: string; reference: string } | null;
  strokes: SkribblStrokeSegment[];
  chat: SkribblChatMessage[];
  reveal: SkribblRevealPayload | null;
  players: RoomPlayer[];
  currentUserId: string;
  onPickWord: (wordIndex: number) => void;
  onDrawStroke: (stroke: SkribblStrokeSegment) => void;
  onClearCanvas: () => void;
  onUndoStroke: (strokeId: string) => void;
  onSendGuess: (guess: string) => void;
  onLeave: () => void;
}

const PALETTE = [
  '#18181b',
  '#ffffff',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#3b82f6',
  '#a855f7',
  '#ec4899',
  '#92400e',
];

const BRUSH_SIZES = [4, 8, 14, 22];

export const SkribblGame: React.FC<Props> = ({
  state,
  wordChoices,
  secretWord,
  strokes,
  chat,
  reveal,
  players,
  currentUserId,
  onPickWord,
  onDrawStroke,
  onClearCanvas,
  onUndoStroke,
  onSendGuess,
  onLeave,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const currentStrokeIdRef = useRef<string>('');
  const strokeHistoryRef = useRef<string[]>([]);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const [color, setColor] = useState('#18181b');
  const [brushSize, setBrushSize] = useState(8);
  const [isEraser, setIsEraser] = useState(false);
  const [guess, setGuess] = useState('');
  const [timeLeftMs, setTimeLeftMs] = useState(state.durationMs);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [keyboardCollapsed, setKeyboardCollapsed] = useState(false);

  const isDrawer = state.drawerId === currentUserId;
  const me = players.find((p) => p.userId === currentUserId);
  const alreadyGuessed = Boolean(me?.answeredThisRound);

  // Countdown timer
  useEffect(() => {
    setTimeLeftMs(state.durationMs);
    const start = Date.now();
    const interval = setInterval(() => {
      const rem = Math.max(0, state.durationMs - (Date.now() - start));
      setTimeLeftMs(rem);
      if (rem === 0) clearInterval(interval);
    }, 100);
    return () => clearInterval(interval);
  }, [state.round, state.phase, state.durationMs]);

  // Reset undo history on new round
  useEffect(() => {
    strokeHistoryRef.current = [];
  }, [state.round]);

  // Small confetti burst when guessing the word correctly
  useEffect(() => {
    if (alreadyGuessed && !isDrawer && !reveal) {
      fireRoundWinConfetti();
      playWin();
    }
  }, [alreadyGuessed, isDrawer, reveal]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat.length]);

  // Redraw canvas whenever strokes change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const s of strokes) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.beginPath();
      ctx.moveTo(s.x0 * canvas.width, s.y0 * canvas.height);
      ctx.lineTo(s.x1 * canvas.width, s.y1 * canvas.height);
      ctx.stroke();
    }
  }, [strokes]);

  const getNormalizedCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawer || state.phase !== 'drawing' || reveal) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getNormalizedCoords(e);
    lastPointRef.current = pt;
    const strokeId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    currentStrokeIdRef.current = strokeId;
    strokeHistoryRef.current.push(strokeId);

    const activeColor = isEraser ? '#ffffff' : color;
    onDrawStroke({
      strokeId,
      x0: pt.x,
      y0: pt.y,
      x1: pt.x,
      y1: pt.y,
      color: activeColor,
      size: brushSize,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !isDrawer || state.phase !== 'drawing' || reveal) return;
    const last = lastPointRef.current;
    if (!last) return;
    const next = getNormalizedCoords(e);
    const activeColor = isEraser ? '#ffffff' : color;

    onDrawStroke({
      strokeId: currentStrokeIdRef.current,
      x0: last.x,
      y0: last.y,
      x1: next.x,
      y1: next.y,
      color: activeColor,
      size: brushSize,
    });
    lastPointRef.current = next;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleUndo = () => {
    const lastId = strokeHistoryRef.current.pop();
    if (lastId) onUndoStroke(lastId);
  };

  const submitGuess = () => {
    if (!guess.trim() || isDrawer || alreadyGuessed || state.phase !== 'drawing' || reveal) return;
    onSendGuess(guess.trim());
    setGuess('');
  };

  const handleGuessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitGuess();
  };

  const canType = !isDrawer && !alreadyGuessed && state.phase === 'drawing' && !reveal;

  const progressPct = Math.max(0, Math.min(100, (timeLeftMs / state.durationMs) * 100));
  const secondsLeft = Math.ceil(timeLeftMs / 1000);

  useCountdownAudio(
    secondsLeft,
    state.phase === 'drawing' && !reveal,
    `${state.round}-${state.phase}`
  );

  return (
    <div
      className={`relative max-w-5xl mx-auto px-4 py-5 space-y-4 ${
        canType && !keyboardCollapsed ? 'pb-64' : ''
      }`}
    >
      <GameBackgroundParticles />
      <LeaveGameModal
        isOpen={showLeaveModal}
        onCancel={() => setShowLeaveModal(false)}
        onConfirm={onLeave}
      />

      {/* Top HUD */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 bg-zinc-900/90 border-2 border-white/15 border-b-4 border-b-zinc-950 rounded-2xl px-4 py-3 shadow-lg">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowLeaveModal(true)}
            title="Exit Game"
            className="p-2 rounded-xl bg-zinc-800/90 border border-white/10 text-zinc-300 hover:text-white active:scale-95 transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="px-3 py-1 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-extrabold uppercase">
            Round {state.round} / {state.totalRounds}
          </span>
          {state.category && (
            <span className="text-xs font-bold text-zinc-300 hidden sm:inline">
              {state.category}
            </span>
          )}
        </div>

        {/* Word / Masked Word */}
        <div className="text-center">
          {state.phase === 'choosing' ? (
            <span className="text-sm font-bold text-orange-300">
              {isDrawer ? 'Pick a word to draw!' : `${state.drawerNickname} is choosing a word...`}
            </span>
          ) : isDrawer && secretWord ? (
            <div className="space-y-0.5">
              <span className="font-display text-lg sm:text-xl font-bold tracking-wide text-emerald-300">
                {secretWord.word}
              </span>
              <span className="block text-[10px] font-semibold text-zinc-400">
                {secretWord.reference}
              </span>
            </div>
          ) : (
            <span className="font-mono text-lg sm:text-xl font-extrabold tracking-[0.22em] text-white">
              {state.maskedWord}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {!reveal && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-extrabold ${
                secondsLeft <= 5
                  ? 'bg-rose-500/25 border-rose-400/50 text-rose-200 animate-pulse'
                  : 'bg-zinc-800/90 border-white/10 text-zinc-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {secondsLeft}s
            </span>
          )}
          <div className="font-display font-bold text-lg text-orange-300">
            {me?.score.toLocaleString() ?? 0} pts
          </div>
          <SoundToggleButton />
        </div>
      </div>

      {/* Timer Bar */}
      {!reveal && (
        <div className="relative z-10 w-full h-2.5 rounded-full bg-zinc-900/90 border border-white/15 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-rose-400 to-orange-400 transition-all duration-100"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Main Grid: Canvas + Chat */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Canvas Area */}
        <div className="lg:col-span-2 space-y-3">
          <div className="relative rounded-3xl overflow-hidden border-2 border-zinc-400/30 bg-white shadow-xl aspect-[4/3]">
            <canvas
              ref={canvasRef}
              width={800}
              height={600}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`w-full h-full touch-none ${
                isDrawer && state.phase === 'drawing' && !reveal
                  ? 'cursor-crosshair'
                  : 'cursor-default'
              }`}
            />

            {/* Choosing Word Overlay */}
            {state.phase === 'choosing' && !reveal && (
              <div className="absolute inset-0 bg-zinc-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-4">
                {isDrawer ? (
                  <>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
                      Your Turn to Draw!
                    </div>
                    <h2 className="font-display text-2xl font-bold text-white">
                      Choose a Biblical Word
                    </h2>
                    <div className="flex flex-wrap justify-center gap-3">
                      {wordChoices.map((choice, idx) => (
                        <button
                          key={choice.word}
                          onClick={() => onPickWord(idx)}
                          className="px-5 py-3 rounded-2xl bg-gradient-to-b from-orange-400 to-orange-500 border-b-4 border-orange-700 text-zinc-950 font-extrabold text-sm hover:brightness-110 active:translate-y-0.5 transition cursor-pointer"
                        >
                          <div>{choice.word}</div>
                          <div className="text-[10px] opacity-80 font-bold">{choice.category}</div>
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="space-y-2">
                    <Paintbrush className="w-10 h-10 text-rose-400 mx-auto animate-bounce" />
                    <h2 className="font-display text-2xl font-bold text-white">
                      {state.drawerNickname} is picking a word...
                    </h2>
                    <p className="text-xs text-zinc-300">Get ready to guess in chat!</p>
                  </div>
                )}
              </div>
            )}

            {/* Reveal Overlay */}
            {reveal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 bg-zinc-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-3"
              >
                <div className="text-xs font-extrabold uppercase tracking-wider text-orange-300">
                  The Word Was
                </div>
                <div className="font-display text-3xl sm:text-4xl font-bold text-white">
                  {reveal.word}
                </div>
                {reveal.reference && (
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-fuchsia-200">
                    <BookOpen className="w-4 h-4 text-orange-300" />
                    {reveal.reference}
                  </div>
                )}
              </motion.div>
            )}
          </div>

          {/* Drawer Toolbar */}
          {isDrawer && state.phase === 'drawing' && !reveal && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-zinc-950/85 border border-zinc-400/30">
              {/* Colors */}
              <div className="flex flex-wrap items-center gap-1.5">
                {PALETTE.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setColor(c);
                      setIsEraser(false);
                    }}
                    className={`w-7 h-7 rounded-full border-2 transition cursor-pointer ${
                      !isEraser && color === c
                        ? 'border-orange-400 scale-110'
                        : 'border-zinc-500/50'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Color ${c}`}
                  />
                ))}
              </div>

              {/* Brush Sizes & Actions */}
              <div className="flex items-center gap-2">
                {BRUSH_SIZES.map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setBrushSize(sz)}
                    className={`w-8 h-8 rounded-xl flex items-center justify-center border transition cursor-pointer ${
                      brushSize === sz
                        ? 'bg-orange-400/25 border-orange-400'
                        : 'bg-zinc-900 border-zinc-600/40'
                    }`}
                    aria-label={`Brush size ${sz}`}
                  >
                    <span
                      className="rounded-full bg-white"
                      style={{ width: Math.min(sz, 18), height: Math.min(sz, 18) }}
                    />
                  </button>
                ))}

                <button
                  onClick={() => setIsEraser((v) => !v)}
                  className={`p-2 rounded-xl border transition cursor-pointer ${
                    isEraser
                      ? 'bg-rose-500/30 border-rose-400 text-rose-200'
                      : 'bg-zinc-900 border-zinc-600/40 text-zinc-300'
                  }`}
                  title="Eraser"
                >
                  <Eraser className="w-4 h-4" />
                </button>

                <button
                  onClick={handleUndo}
                  className="p-2 rounded-xl bg-zinc-900 border border-zinc-600/40 text-zinc-300 hover:text-white transition cursor-pointer"
                  title="Undo"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  onClick={onClearCanvas}
                  className="p-2 rounded-xl bg-zinc-900 border border-zinc-600/40 text-rose-300 hover:bg-rose-500/20 transition cursor-pointer"
                  title="Clear Canvas"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Panel: Live Guesses & Mini Scoreboard */}
        <div className="flex flex-col rounded-3xl bg-zinc-950/85 border border-zinc-400/30 overflow-hidden h-[420px] lg:h-auto">
          {/* Mini Players Strip */}
          <div className="p-3 border-b border-zinc-700/60 flex flex-wrap gap-1.5">
            {players.map((p) => (
              <span
                key={p.userId}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  p.userId === state.drawerId
                    ? 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                    : p.answeredThisRound
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                }`}
              >
                {p.userId === state.drawerId && '✏️'}
                {p.answeredThisRound && p.userId !== state.drawerId && (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                )}
                {p.nickname}: {p.score}
              </span>
            ))}
          </div>

          {/* Chat Feed */}
          <div className="flex-1 overflow-y-auto p-3 space-y-1.5 text-sm">
            {chat.length === 0 && (
              <p className="text-xs text-zinc-500 text-center py-6">
                Type your guesses below!
              </p>
            )}
            {chat.map((msg) => (
              <div
                key={msg.id}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold ${
                  msg.type === 'correct'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                    : msg.type === 'close'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                      : 'bg-zinc-900/70 text-zinc-200'
                }`}
              >
                {msg.type === 'guess' ? (
                  <>
                    <span className="font-extrabold text-orange-300">{msg.nickname}: </span>
                    <span>{msg.text}</span>
                  </>
                ) : (
                  <span>{msg.text}</span>
                )}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Guess Input */}
          <form onSubmit={handleGuessSubmit} className="p-2.5 border-t border-zinc-700/60 flex gap-2">
            <input
              type="text"
              readOnly
              inputMode="none"
              onClick={() => canType && keyboardCollapsed && setKeyboardCollapsed(false)}
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              disabled={isDrawer || alreadyGuessed || state.phase !== 'drawing' || Boolean(reveal)}
              placeholder={
                isDrawer
                  ? 'You are drawing!'
                  : alreadyGuessed
                    ? 'You guessed it!'
                    : 'Type your guess...'
              }
              className="flex-1 min-w-0 rounded-xl bg-zinc-900 border border-zinc-600/50 px-3 py-2 text-sm text-white placeholder:text-zinc-400 focus:outline-none focus:border-orange-400 disabled:opacity-50 cursor-pointer"
            />
            <button
              type="submit"
              disabled={
                !guess.trim() ||
                isDrawer ||
                alreadyGuessed ||
                state.phase !== 'drawing' ||
                Boolean(reveal)
              }
              className="px-3.5 py-2 rounded-xl bg-orange-400 text-zinc-950 font-extrabold disabled:opacity-40 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      <InAppKeyboard
        value={guess}
        onChange={setGuess}
        onSubmit={submitGuess}
        visible={canType}
        collapsed={keyboardCollapsed}
        onToggleCollapse={() => setKeyboardCollapsed((c) => !c)}
        submitLabel="Send"
      />
    </div>
  );
};
