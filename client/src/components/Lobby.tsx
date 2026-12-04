import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Check, Play, ArrowLeft, Crown, Zap, HelpCircle, MessageSquareQuote, Smile, Paintbrush } from 'lucide-react';
import { DifficultyLevel, GameType, RoomState } from '../types';
import { PlayerAvatar } from './PlayerAvatar';
import { playJoin } from '../sound';
import { SoundToggleButton } from './SoundToggleButton';

interface ReactionBubble {
  id: string;
  nickname: string;
  emoji: string;
}

interface Props {
  room: RoomState;
  currentUserId: string;
  reactions: ReactionBubble[];
  onConfigure: (gameType: GameType, roundCount: number, difficulty?: DifficultyLevel) => void;
  onStart: () => void;
  onLeave: () => void;
  onSendReaction: (emoji: string) => void;
}

const EMOJIS = ['🔥', '🙏', '🎉', '😂', '💡', '⚡'];

export const Lobby: React.FC<Props> = ({
  room,
  currentUserId,
  reactions,
  onConfigure,
  onStart,
  onLeave,
  onSendReaction,
}) => {
  const [copied, setCopied] = useState(false);
  const isHost = room.hostUserId === currentUserId;

  useEffect(() => {
    playJoin();
  }, []);

  const copyCode = () => {
    navigator.clipboard.writeText(room.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6 relative">
      {/* Floating Emoji Reactions */}
      <div className="fixed bottom-24 right-6 z-50 pointer-events-none flex flex-col-reverse gap-2">
        <AnimatePresence>
          {reactions.map((r) => (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 20, scale: 0.6 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -30, scale: 0.8 }}
              className="px-3.5 py-2 rounded-full bg-zinc-900/90 border border-orange-400/40 shadow-lg flex items-center gap-2 text-sm font-bold"
            >
              <span className="text-xl">{r.emoji}</span>
              <span className="text-orange-200">{r.nickname}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onLeave}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900/60 border border-zinc-400/30 text-zinc-200 hover:text-white font-semibold text-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Leave Room
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={copyCode}
            className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl bg-orange-400 text-zinc-950 font-extrabold shadow-lg hover:brightness-110 transition cursor-pointer"
          >
            <span className="text-xs uppercase tracking-wider opacity-80">Room Code</span>
            <span className="font-mono text-xl tracking-widest">{room.code}</span>
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>
          <SoundToggleButton className="p-2.5 rounded-2xl" />
        </div>
      </div>

      {/* Main Lobby Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="clay-card p-6 md:p-8 space-y-6"
      >
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200 text-xs font-bold uppercase tracking-wider mb-2">
            {room.gameType === 'trivia' && (
              <>
                <Zap className="w-3.5 h-3.5 text-orange-300" /> Live Bible Trivia
              </>
            )}
            {room.gameType === 'riddles' && (
              <>
                <HelpCircle className="w-3.5 h-3.5 text-orange-300" /> Scripture Riddles
              </>
            )}
            {room.gameType === 'who_said_it' && (
              <>
                <MessageSquareQuote className="w-3.5 h-3.5 text-sky-300" /> Who Said It?
              </>
            )}
            {room.gameType === 'emoji_pictionary' && (
              <>
                <Smile className="w-3.5 h-3.5 text-emerald-300" /> Bible Emoji Pictionary
              </>
            )}
            {room.gameType === 'skribbl' && (
              <>
                <Paintbrush className="w-3.5 h-3.5 text-rose-300" /> Scripture Sketch
              </>
            )}
            <span>· {room.roundCount} Rounds</span>
            {room.gameType !== 'skribbl' && (
              <span className="capitalize">· {room.difficulty ?? 'medium'}</span>
            )}
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-white">
            Waiting for Friends to Join...
          </h1>
          <p className="text-zinc-200/80 text-sm mt-1">
            Drop the code <span className="font-mono font-bold text-orange-300">{room.code}</span> in
            your group chat!
          </p>
        </div>

        {/* Host Controls */}
        {isHost && (
          <div className="flex flex-wrap items-center justify-between gap-4">


            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-300">Rounds:</span>
              {[3, 5, 8].map((n) => (
                <button
                  key={n}
                  onClick={() => onConfigure(room.gameType, n, room.difficulty)}
                  className={`w-9 h-9 rounded-xl font-bold text-sm transition cursor-pointer ${room.roundCount === n
                    ? 'bg-orange-400 text-zinc-950'
                    : 'bg-zinc-950/60 text-zinc-200'
                    }`}
                >
                  {n}
                </button>
              ))}
            </div>

            {room.gameType !== 'skribbl' && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-300">Difficulty:</span>
                {(['easy', 'medium', 'hard'] as const).map((level) => (
                  <button
                    key={level}
                    onClick={() => onConfigure(room.gameType, room.roundCount, level)}
                    className={`px-3 h-9 rounded-xl font-bold text-xs capitalize transition cursor-pointer ${(room.difficulty ?? 'medium') === level
                      ? 'bg-orange-400 text-zinc-950'
                      : 'bg-zinc-950/60 text-zinc-200 hover:bg-zinc-900'
                      }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Players Grid */}
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-zinc-300 mb-3">
            Players in Lobby ({room.players.length})
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {room.players.map((p) => (
              <motion.div
                key={p.userId}
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="p-3.5 flex items-center gap-3"
              >
                <PlayerAvatar
                  nickname={p.nickname}
                  avatarUrl={p.avatarUrl}
                  className="w-10 h-10 rounded-xl border border-orange-300/60"
                  textClassName="text-sm"
                />
                <div className="min-w-0">
                  <div className="font-bold text-white text-sm truncate flex items-center gap-1">
                    {p.nickname}
                    {p.userId === room.hostUserId && (
                      <Crown className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] text-emerald-300 font-semibold">Ready</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Emoji Reaction Bar + Start Button */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-zinc-500/20">
          <div className="flex items-center gap-2">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => onSendReaction(emoji)}
                className="w-10 h-10 rounded-xl bg-zinc-900/60 hover:bg-zinc-800 border border-zinc-500/30 text-lg transition active:scale-90 cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>

          {isHost ? (
            <button
              onClick={onStart}
              className="px-8 py-3.5 clay-btn bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-extrabold text-lg flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Start Game
            </button>
          ) : (
            <div className="text-sm font-semibold text-orange-200 animate-pulse">
              Waiting for host to start...
            </div>
          )}
        </div>

        <p className='text-xs'>Select Another Game:</p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onConfigure('trivia', room.roundCount)}
            className={`px-3.5 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${room.gameType === 'trivia'
              ? 'bg-fuchsia-500 text-white shadow'
              : 'bg-zinc-950/60 text-zinc-200'
              }`}
          >
            Bible Trivia
          </button>
          <button
            onClick={() => onConfigure('riddles', room.roundCount)}
            className={`px-3.5 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${room.gameType === 'riddles'
              ? 'bg-orange-500 text-zinc-950 shadow'
              : 'bg-zinc-950/60 text-zinc-200'
              }`}
          >
            Scripture Riddles
          </button>
          <button
            onClick={() => onConfigure('who_said_it', room.roundCount)}
            className={`px-3.5 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${room.gameType === 'who_said_it'
              ? 'bg-sky-500 text-zinc-950 shadow'
              : 'bg-zinc-950/60 text-zinc-200'
              }`}
          >
            Who Said It?
          </button>
          <button
            onClick={() => onConfigure('emoji_pictionary', room.roundCount)}
            className={`px-3.5 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${room.gameType === 'emoji_pictionary'
              ? 'bg-emerald-500 text-zinc-950 shadow'
              : 'bg-zinc-950/60 text-zinc-200'
              }`}
          >
            Emoji Pictionary
          </button>
          <button
            onClick={() => onConfigure('skribbl', room.roundCount)}
            className={`px-3.5 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${room.gameType === 'skribbl'
              ? 'bg-rose-500 text-white shadow'
              : 'bg-zinc-950/60 text-zinc-200'
              }`}
          >
            Scripture Sketch
          </button>
        </div>
      </motion.div>
    </div>
  );
};
