export interface GameAvatar {
  id: string;
  name: string;
  category: 'animate' | 'inanimate';
  url: string;
}

export const GAME_AVATARS: GameAvatar[] = [
  {
    id: 'lion-of-judah',
    name: 'Lion of Judah',
    category: 'animate',
    url: `${import.meta.env.BASE_URL}avatars/lion-of-judah.webp`,
  },
  {
    id: 'peace-dove',
    name: 'Peace Dove',
    category: 'animate',
    url: `${import.meta.env.BASE_URL}avatars/peace-dove.webp`,
  },
  {
    id: 'shepherd-lamb',
    name: "Shepherd's Lamb",
    category: 'animate',
    url: `${import.meta.env.BASE_URL}avatars/shepherd-lamb.webp`,
  },
  {
    id: 'soaring-eagle',
    name: 'Soaring Eagle',
    category: 'animate',
    url: `${import.meta.env.BASE_URL}avatars/soaring-eagle.webp`,
  },
  {
    id: 'ichthys-fish',
    name: 'Ichthys Fish',
    category: 'animate',
    url: `${import.meta.env.BASE_URL}avatars/ichthys-fish.webp`,
  },
  {
    id: 'living-flame',
    name: 'Living Flame',
    category: 'inanimate',
    url: `${import.meta.env.BASE_URL}avatars/living-flame.webp`,
  },
  {
    id: 'shield-of-faith',
    name: 'Shield of Faith',
    category: 'inanimate',
    url: `${import.meta.env.BASE_URL}avatars/shield-of-faith.webp`,
  },
  {
    id: 'crown-of-glory',
    name: 'Crown of Glory',
    category: 'inanimate',
    url: `${import.meta.env.BASE_URL}avatars/crown-of-glory.svg`,
  },
  {
    id: 'scroll-of-truth',
    name: 'Scroll of Truth',
    category: 'inanimate',
    url: `${import.meta.env.BASE_URL}avatars/scroll-of-truth.svg`,
  },
  {
    id: 'lighthouse-hope',
    name: 'Lighthouse of Hope',
    category: 'inanimate',
    url: `${import.meta.env.BASE_URL}avatars/lighthouse-hope.svg`,
  },
];
