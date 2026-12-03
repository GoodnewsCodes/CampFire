import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { GAME_AVATARS, resolveAvatarSrc } from '../avatars';

interface PlayerAvatarProps {
  nickname: string;
  avatarUrl?: string;
  className?: string;
  textClassName?: string;
}

function getFallbackAvatarUrl(nickname: string): string {
  const seed = nickname || 'TT';
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return GAME_AVATARS[hash % GAME_AVATARS.length].url;
}

/**
 * Renders a player's game avatar PFP, falling back to a deterministic game avatar
 * (never Google PFPs or text initials).
 */
export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  nickname,
  avatarUrl,
  className = 'w-11 h-11 rounded-2xl border-2 border-yellow-200/80',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  const isGameAvatar = Boolean(avatarUrl && /\/avatars\/[^/?#]+$/.test(avatarUrl));
  const resolvedUrl = resolveAvatarSrc(
    !imgError && isGameAvatar ? avatarUrl! : getFallbackAvatarUrl(nickname)
  );

  return (
    <div className={`overflow-hidden bg-zinc-900 shrink-0 ${className}`}>
      <img
        src={resolvedUrl}
        alt={nickname || 'Player avatar'}
        onError={() => setImgError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};

interface AvatarPickerProps {
  selectedUrl?: string;
  onSelect: (url: string) => void;
  disabled?: boolean;
}

/**
 * Grid picker for the 10 Christian faith-based game avatars (animate & inanimate).
 */
export const AvatarPicker: React.FC<AvatarPickerProps> = ({
  selectedUrl,
  onSelect,
  disabled = false,
}) => {
  return (
    <div className="grid grid-cols-5 gap-2.5">
      {GAME_AVATARS.map((avatar) => {
        const isSelected =
          selectedUrl === avatar.url ||
          (selectedUrl ? resolveAvatarSrc(selectedUrl) === resolveAvatarSrc(avatar.url) : false);
        return (
          <button
            key={avatar.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(avatar.url)}
            title={`${avatar.name} (${avatar.category})`}
            className={`group relative aspect-square rounded-2xl overflow-hidden border-2 transition cursor-pointer ${
              isSelected
                ? 'border-orange-400 ring-2 ring-orange-400/50 scale-[1.04] shadow-[0_0_16px_rgba(251,146,60,0.45)]'
                : 'border-white/15 hover:border-white/45 opacity-85 hover:opacity-100'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <img
              src={resolveAvatarSrc(avatar.url)}
              alt={avatar.name}
              className="w-full h-full object-cover"
            />
            {isSelected && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-orange-400 text-zinc-950 flex items-center justify-center shadow">
                <Check className="w-3 h-3 stroke-[3]" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
