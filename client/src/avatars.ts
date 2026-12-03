export interface GameAvatar {
  id: string;
  name: string;
  category: 'animate' | 'inanimate';
  url: string;
}

export function resolveAvatarSrc(avatarUrl: string): string {
  const match = avatarUrl.match(/\/avatars\/[^/?#]+$/);
  if (match) {
    return `${import.meta.env.BASE_URL}${match[0].slice(1)}`;
  }
  return avatarUrl;
}

export const GAME_AVATARS: GameAvatar[] = [
  {
    id: 'lion-of-judah',
    name: 'Lion of Judah',
    category: 'animate',
    url: '/avatars/lion-of-judah.webp',
  },
  {
    id: 'peace-dove',
    name: 'Peace Dove',
    category: 'animate',
    url: '/avatars/peace-dove.webp',
  },
  {
    id: 'shepherd-lamb',
    name: "Shepherd's Lamb",
    category: 'animate',
    url: '/avatars/shepherd-lamb.webp',
  },
  {
    id: 'soaring-eagle',
    name: 'Soaring Eagle',
    category: 'animate',
    url: '/avatars/soaring-eagle.webp',
  },
  {
    id: 'ichthys-fish',
    name: 'Ichthys Fish',
    category: 'animate',
    url: '/avatars/ichthys-fish.webp',
  },
  {
    id: 'living-flame',
    name: 'Living Flame',
    category: 'inanimate',
    url: '/avatars/living-flame.webp',
  },
  {
    id: 'shield-of-faith',
    name: 'Shield of Faith',
    category: 'inanimate',
    url: '/avatars/shield-of-faith.webp',
  },
  {
    id: 'crown-of-glory',
    name: 'Crown of Glory',
    category: 'inanimate',
    url: '/avatars/crown-of-glory.svg',
  },
  {
    id: 'scroll-of-truth',
    name: 'Scroll of Truth',
    category: 'inanimate',
    url: '/avatars/scroll-of-truth.svg',
  },
  {
    id: 'lighthouse-hope',
    name: 'Lighthouse of Hope',
    category: 'inanimate',
    url: '/avatars/lighthouse-hope.svg',
  },
];
