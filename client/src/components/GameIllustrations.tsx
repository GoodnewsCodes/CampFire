import React from 'react';
import { motion } from 'framer-motion';

/**
 * Ambient floating game particles (embers & stars) for the mobile game canvas.
 */
export const GameBackgroundParticles: React.FC = () => {
  const particles = [
    { left: '8%', top: '18%', size: 6, color: '#fb923c', delay: 0, dur: 4.2 },
    { left: '88%', top: '14%', size: 8, color: '#facc15', delay: 0.8, dur: 5.0 },
    { left: '22%', top: '42%', size: 5, color: '#c084fc', delay: 1.4, dur: 4.6 },
    { left: '78%', top: '52%', size: 7, color: '#fb923c', delay: 0.4, dur: 3.9 },
    { left: '14%', top: '72%', size: 6, color: '#34d399', delay: 1.1, dur: 4.8 },
    { left: '92%', top: '76%', size: 5, color: '#facc15', delay: 1.9, dur: 4.1 },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      {/* Subtle top radial glow */}
      <div
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[280px] rounded-full opacity-25 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(249,115,22,0.55) 0%, rgba(168,85,247,0.25) 55%, transparent 75%)',
        }}
      />
      {particles.map((p, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            boxShadow: `0 0 ${p.size * 2}px ${p.color}`,
          }}
          animate={{
            y: [0, -18, 0],
            opacity: [0.25, 0.85, 0.25],
            scale: [0.9, 1.25, 0.9],
          }}
          transition={{
            duration: p.dur,
            repeat: Infinity,
            delay: p.delay,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
};

/**
 * Illustrated Live Bible Trivia emblem: glowing lightning bolt + quiz star burst.
 */
export const TriviaIllustration: React.FC<{ className?: string }> = ({ className = 'w-20 h-20' }) => (
  <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="triviaBg" x1="15" y1="10" x2="85" y2="90" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FDE047" />
        <stop offset="1" stopColor="#F97316" />
      </linearGradient>
      <linearGradient id="triviaShield" x1="20" y1="15" x2="80" y2="85" gradientUnits="userSpaceOnUse">
        <stop stopColor="#E879F9" />
        <stop offset="1" stopColor="#7E22CE" />
      </linearGradient>
    </defs>
    {/* Back starburst */}
    <motion.path
      d="M50 6L59 24L79 20L71 39L89 50L71 61L79 80L59 76L50 94L41 76L21 80L29 61L11 50L29 39L21 20L41 24L50 6Z"
      fill="url(#triviaShield)"
      stroke="#FAF5FF"
      strokeOpacity="0.45"
      strokeWidth="2.5"
      animate={{ rotate: [0, 6, 0, -6, 0] }}
      transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: '50px 50px' }}
    />
    {/* Inner badge */}
    <circle cx="50" cy="50" r="26" fill="#3B0764" fillOpacity="0.65" />
    {/* Lightning bolt */}
    <motion.path
      d="M55 20L32 54H49L44 80L68 45H51L55 20Z"
      fill="url(#triviaBg)"
      stroke="#FEF08A"
      strokeWidth="2.5"
      strokeLinejoin="round"
      animate={{ scale: [1, 1.07, 1] }}
      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: '50px 50px' }}
    />
    {/* Sparkles */}
    <circle cx="22" cy="28" r="3" fill="#FEF08A" />
    <circle cx="80" cy="30" r="2.5" fill="#FDE047" />
    <circle cx="76" cy="74" r="3" fill="#FDBA74" />
  </svg>
);

/**
 * Illustrated Scripture Riddles emblem: ancient parchment scroll + glowing question rune.
 */
export const RiddleIllustration: React.FC<{ className?: string }> = ({ className = 'w-20 h-20' }) => (
  <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="scrollBody" x1="25" y1="20" x2="75" y2="82" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FEF3C7" />
        <stop offset="1" stopColor="#F59E0B" />
      </linearGradient>
      <linearGradient id="scrollRoll" x1="20" y1="15" x2="80" y2="30" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FDBA74" />
        <stop offset="1" stopColor="#C2410C" />
      </linearGradient>
    </defs>
    {/* Glow aura */}
    <circle cx="50" cy="50" r="38" fill="#FB923C" fillOpacity="0.22" />
    {/* Scroll main sheet */}
    <motion.g
      animate={{ y: [0, -3, 0] }}
      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
    >
      <rect
        x="26"
        y="22"
        width="48"
        height="56"
        rx="8"
        fill="url(#scrollBody)"
        stroke="#7C2D12"
        strokeWidth="3"
      />
      {/* Top & bottom scroll rollers */}
      <rect x="20" y="16" width="60" height="12" rx="6" fill="url(#scrollRoll)" stroke="#7C2D12" strokeWidth="2.5" />
      <rect x="20" y="72" width="60" height="12" rx="6" fill="url(#scrollRoll)" stroke="#7C2D12" strokeWidth="2.5" />
      {/* Question mark rune */}
      <path
        d="M43 40C43 35.5 46.5 33 50.5 33C54.5 33 57.5 35.5 57.5 39.2C57.5 42.5 55 44.2 52.3 45.8C50.4 47 49.5 48.2 49.5 51V52.5"
        stroke="#7C2D12"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="49.5" cy="60.5" r="3.2" fill="#7C2D12" />
    </motion.g>
    {/* Floating sparkles */}
    <motion.circle
      cx="18"
      cy="46"
      r="3.2"
      fill="#FEF08A"
      animate={{ opacity: [0.4, 1, 0.4], scale: [0.8, 1.2, 0.8] }}
      transition={{ duration: 2, repeat: Infinity }}
    />
    <motion.circle
      cx="84"
      cy="38"
      r="2.8"
      fill="#FEF08A"
      animate={{ opacity: [1, 0.3, 1], scale: [1.1, 0.8, 1.1] }}
      transition={{ duration: 2.4, repeat: Infinity }}
    />
  </svg>
);

/**
 * Illustrated Campfire / Tribe Emblem for Group & Empty states.
 */
export const TribeCampfireIllustration: React.FC<{ className?: string }> = ({
  className = 'w-28 h-28',
}) => (
  <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="outerFlame" x1="60" y1="16" x2="60" y2="86" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FDE047" />
        <stop offset="0.55" stopColor="#F97316" />
        <stop offset="1" stopColor="#EA580C" />
      </linearGradient>
      <linearGradient id="innerFlame" x1="60" y1="38" x2="60" y2="84" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FEF9C3" />
        <stop offset="1" stopColor="#FACC15" />
      </linearGradient>
    </defs>
    {/* Warm glow */}
    <circle cx="60" cy="60" r="46" fill="#F97316" fillOpacity="0.16" />
    {/* Crossed logs */}
    <rect
      x="28"
      y="84"
      width="64"
      height="11"
      rx="5.5"
      transform="rotate(-12 28 84)"
      fill="#78350F"
      stroke="#451A03"
      strokeWidth="2.5"
    />
    <rect
      x="30"
      y="72"
      width="64"
      height="11"
      rx="5.5"
      transform="rotate(12 30 72)"
      fill="#92400E"
      stroke="#451A03"
      strokeWidth="2.5"
    />
    {/* Animated outer flame */}
    <motion.path
      d="M60 18C60 18 84 42 84 63C84 76.5 73.2 87 60 87C46.8 87 36 76.5 36 63C36 52 42 42 46 37C46 44 50 47 50 47C50 47 49 30 60 18Z"
      fill="url(#outerFlame)"
      stroke="#FFF7ED"
      strokeOpacity="0.5"
      strokeWidth="2"
      animate={{ scaleY: [1, 1.06, 0.97, 1], scaleX: [1, 0.97, 1.03, 1] }}
      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: '60px 84px' }}
    />
    {/* Inner flame */}
    <motion.path
      d="M60 44C60 44 71 56 71 67C71 74 66 80 60 80C54 80 49 74 49 67C49 58 55 50 60 44Z"
      fill="url(#innerFlame)"
      animate={{ scaleY: [1, 1.08, 1] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: '60px 80px' }}
    />
    {/* Rising sparks */}
    <motion.circle
      cx="44"
      cy="28"
      r="3"
      fill="#FDE047"
      animate={{ y: [0, -10, 0], opacity: [0.3, 1, 0.3] }}
      transition={{ duration: 2.1, repeat: Infinity }}
    />
    <motion.circle
      cx="78"
      cy="24"
      r="2.5"
      fill="#FB923C"
      animate={{ y: [0, -12, 0], opacity: [0.4, 1, 0.4] }}
      transition={{ duration: 2.5, repeat: Infinity, delay: 0.6 }}
    />
  </svg>
);

/**
 * Illustrated Versus Badge for 1v1 Head-to-Head Group Comparison.
 */
export const VersusBadge: React.FC = () => (
  <motion.div
    animate={{ scale: [1, 1.07, 1], rotate: [-2, 2, -2] }}
    transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
    className="relative flex items-center justify-center w-12 h-12 shrink-0"
  >
    <div className="absolute inset-0 rounded-2xl rotate-45 bg-gradient-to-br from-orange-400 to-rose-500 border-2 border-yellow-200 shadow-[0_6px_16px_rgba(249,115,22,0.5)]" />
    <span className="relative font-display font-black text-sm tracking-tight text-zinc-950">
      VS
    </span>
  </motion.div>
);

/**
 * Illustrated "Who Said It?" emblem: glowing golden speech bubble with quotation marks.
 */
export const WhoSaidItIllustration: React.FC<{ className?: string }> = ({
  className = 'w-20 h-20',
}) => (
  <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="quoteBubble" x1="15" y1="15" x2="85" y2="85" gradientUnits="userSpaceOnUse">
        <stop stopColor="#38BDF8" />
        <stop offset="1" stopColor="#2563EB" />
      </linearGradient>
    </defs>
    <circle cx="50" cy="50" r="38" fill="#38BDF8" fillOpacity="0.18" />
    <motion.g
      animate={{ y: [0, -3, 0] }}
      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
    >
      <path
        d="M22 28C22 22.5 26.5 18 32 18H68C73.5 18 78 22.5 78 28V58C78 63.5 73.5 68 68 68H44L28 82V68H32C26.5 68 22 63.5 22 58V28Z"
        fill="url(#quoteBubble)"
        stroke="#BAE6FD"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <text
        x="50"
        y="53"
        textAnchor="middle"
        fill="#FEF08A"
        fontSize="30"
        fontWeight="900"
        fontFamily="Georgia, serif"
      >
        “ ”
      </text>
    </motion.g>
    <circle cx="80" cy="24" r="3" fill="#FDE047" />
    <circle cx="20" cy="74" r="2.5" fill="#7DD3FC" />
  </svg>
);

/**
 * Illustrated "Bible Emoji Pictionary" emblem: radiant puzzle badge with sparkle star.
 */
export const EmojiPictionaryIllustration: React.FC<{ className?: string }> = ({
  className = 'w-20 h-20',
}) => (
  <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="emojiCard" x1="18" y1="18" x2="82" y2="82" gradientUnits="userSpaceOnUse">
        <stop stopColor="#34D399" />
        <stop offset="1" stopColor="#059669" />
      </linearGradient>
    </defs>
    <circle cx="50" cy="50" r="38" fill="#34D399" fillOpacity="0.18" />
    <motion.g
      animate={{ rotate: [-2, 2, -2] }}
      transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: '50px 50px' }}
    >
      <rect
        x="20"
        y="22"
        width="60"
        height="56"
        rx="16"
        fill="url(#emojiCard)"
        stroke="#A7F3D0"
        strokeWidth="2.5"
      />
      <circle cx="38" cy="44" r="5" fill="#064E3B" />
      <circle cx="62" cy="44" r="5" fill="#064E3B" />
      <path
        d="M36 57C39.5 63.5 60.5 63.5 64 57"
        stroke="#064E3B"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </motion.g>
    <circle cx="80" cy="26" r="3.2" fill="#FDE047" />
    <circle cx="22" cy="76" r="2.8" fill="#6EE7B7" />
  </svg>
);

/**
 * Illustrated "Scripture Sketch" (Skribbl) emblem: glowing paintbrush & palette.
 */
export const SkribblIllustration: React.FC<{ className?: string }> = ({
  className = 'w-20 h-20',
}) => (
  <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="sketchCanvas" x1="16" y1="18" x2="84" y2="82" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FB7185" />
        <stop offset="1" stopColor="#E11D48" />
      </linearGradient>
    </defs>
    <circle cx="50" cy="50" r="38" fill="#FB7185" fillOpacity="0.18" />
    <motion.g
      animate={{ y: [0, -3, 0] }}
      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
    >
      <rect
        x="18"
        y="22"
        width="64"
        height="52"
        rx="12"
        fill="url(#sketchCanvas)"
        stroke="#FECDD3"
        strokeWidth="2.5"
      />
      <path
        d="M30 58C38 42 48 44 55 54C61 62 67 44 72 38"
        stroke="#FEF08A"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="34" cy="36" r="4" fill="#FFF1F2" />
    </motion.g>
    <circle cx="80" cy="22" r="3" fill="#FDE047" />
    <circle cx="20" cy="78" r="2.5" fill="#FDA4AF" />
  </svg>
);
