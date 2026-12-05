export type GameCategory =
  | "Популярные"
  | "Новые"
  | "Megaways"
  | "Джекпот"
  | "Классика"
  | "Live Казино";

export interface SlotSymbol {
  id: string;
  icon: string;
  imageSrc?: string;
  label: string;
  multiplier3: number;
  multiplier4: number;
  multiplier5: number;
  isWild?: boolean;
  isScatter?: boolean;
  color: string;
}

export interface GameItem {
  slug: string;
  title: string;
  provider: string;
  categories: GameCategory[];
  rtp: string;
  volatility: "Высокая" | "Средняя" | "Низкая";
  tag?: "HOT" | "NEW" | "JACKPOT" | "LIVE" | "VIP" | "CLASSIC";
  accentFrom: string;
  accentVia: string;
  accentTo: string;
  badgeColor: string;
  heroGlyph: string;
  secondaryGlyphs: [string, string];
  description: string;
  jackpotPool?: string;
  symbols: SlotSymbol[];
}

export interface HeroSlide {
  id: string;
  badge: string;
  title: string;
  highlight: string;
  subtitle: string;
  ctaLabel: string;
  gameSlug: string;
  ctaHref?: string;
  coverLabel?: string;
  gradient: string;
  accentGlow: string;
  emblem: string;
  stats: { label: string; value: string }[];
}

export interface TopWinner {
  id: string;
  nickname: string;
  gameTitle: string;
  gameSlug: string;
  amount: number;
  timeAgo: string;
  avatarBg: string;
  isUser?: boolean;
}

const BOOK_OF_GAMERU_SYMBOLS: SlotSymbol[] = [
  { id: "book", icon: "📖", imageSrc: "/symbols/book-of-gameru/book_scatter.png", label: "Золотая книга (WILD / SCATTER)", multiplier3: 5, multiplier4: 20, multiplier5: 75, isWild: true, isScatter: true, color: "from-amber-400 to-purple-600" },
  { id: "crown", icon: "👑", imageSrc: "/symbols/book-of-gameru/crown.png", label: "Корона Gameru", multiplier3: 4, multiplier4: 15, multiplier5: 50, color: "from-yellow-300 to-amber-500" },
  { id: "gem", icon: "💎", imageSrc: "/symbols/book-of-gameru/diamond.png", label: "Синий алмаз", multiplier3: 3, multiplier4: 10, multiplier5: 35, color: "from-sky-400 to-blue-600" },
  { id: "ring", icon: "💍", imageSrc: "/symbols/book-of-gameru/ring.png", label: "Королевское кольцо", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-emerald-400 to-teal-600" },
  { id: "ace", icon: "🅰️", imageSrc: "/symbols/book-of-gameru/a.png", label: "Символ A", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-rose-400 to-red-600" },
  { id: "king", icon: "🅺", imageSrc: "/symbols/book-of-gameru/k.png", label: "Символ K", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-indigo-400 to-blue-700" },
];

const DEFAULT_BOOK_SYMBOLS: SlotSymbol[] = [
  { id: "book", icon: "📖", label: "Золотая книга (WILD)", multiplier3: 5, multiplier4: 20, multiplier5: 75, isWild: true, color: "from-amber-400 to-yellow-600" },
  { id: "crown", icon: "👑", label: "Корона Gameru", multiplier3: 4, multiplier4: 15, multiplier5: 50, color: "from-yellow-300 to-amber-500" },
  { id: "gem", icon: "💎", label: "Синий алмаз", multiplier3: 3, multiplier4: 10, multiplier5: 35, color: "from-sky-400 to-blue-600" },
  { id: "star", icon: "⭐", label: "Scatter Звезда", multiplier3: 3, multiplier4: 12, multiplier5: 40, isScatter: true, color: "from-purple-400 to-fuchsia-600" },
  { id: "ring", icon: "💍", label: "Королевское кольцо", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-emerald-400 to-teal-600" },
  { id: "ace", icon: "🅰️", label: "Символ A", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-rose-400 to-red-600" },
  { id: "king", icon: "🅺", label: "Символ K", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-indigo-400 to-blue-700" },
];

const NEON_TREASURES_SYMBOLS: SlotSymbol[] = [
  { id: "wild", icon: "⚡", imageSrc: "/symbols/neon-treasures/neon_wild.png", label: "Неон Wild", multiplier3: 6, multiplier4: 22, multiplier5: 80, isWild: true, color: "from-cyan-400 to-blue-600" },
  { id: "diamond", icon: "💠", imageSrc: "/symbols/neon-treasures/cyber_diamond.png", label: "Кибер-алмаз", multiplier3: 4, multiplier4: 14, multiplier5: 45, color: "from-fuchsia-400 to-purple-600" },
  { id: "seven", icon: "7️⃣", imageSrc: "/symbols/neon-treasures/neon_777.png", label: "Неон 777", multiplier3: 3.5, multiplier4: 12, multiplier5: 38, color: "from-amber-400 to-orange-500" },
  { id: "scatter", icon: "🌟", imageSrc: "/symbols/neon-treasures/bonus_scatter.png", label: "Бонус Scatter", multiplier3: 3, multiplier4: 10, multiplier5: 35, isScatter: true, color: "from-yellow-300 to-amber-500" },
  { id: "dice", icon: "🎲", imageSrc: "/symbols/neon-treasures/dice.png", label: "Кубик удачи", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-sky-400 to-indigo-600" },
  { id: "chip", icon: "🪙", imageSrc: "/symbols/neon-treasures/gold_chip.png", label: "Золотая фишка", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-amber-300 to-yellow-600" },
  { id: "spade", icon: "♠️", imageSrc: "/symbols/neon-treasures/spades.png", label: "Пики", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-slate-400 to-slate-600" },
];

const NEON_SYMBOLS: SlotSymbol[] = [
  { id: "wild", icon: "⚡", label: "Неон Wild", multiplier3: 6, multiplier4: 22, multiplier5: 80, isWild: true, color: "from-cyan-400 to-blue-600" },
  { id: "diamond", icon: "💠", label: "Кибер-алмаз", multiplier3: 4, multiplier4: 14, multiplier5: 45, color: "from-fuchsia-400 to-purple-600" },
  { id: "seven", icon: "7️⃣", label: "Неон 777", multiplier3: 3.5, multiplier4: 12, multiplier5: 38, color: "from-amber-400 to-orange-500" },
  { id: "scatter", icon: "🌟", label: "Бонус Scatter", multiplier3: 3, multiplier4: 10, multiplier5: 35, isScatter: true, color: "from-yellow-300 to-amber-500" },
  { id: "dice", icon: "🎲", label: "Кубик удачи", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-sky-400 to-indigo-600" },
  { id: "chip", icon: "🪙", label: "Золотая фишка", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-amber-300 to-yellow-600" },
  { id: "spade", icon: "♠️", label: "Пики", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-slate-400 to-slate-600" },
];

const FRUIT_BLAZE_SYMBOLS: SlotSymbol[] = [
  { id: "fire7", icon: "🔥", imageSrc: "/symbols/fruit-blaze-deluxe/fire_wild.png", label: "Огонь Wild", multiplier3: 6, multiplier4: 20, multiplier5: 70, isWild: true, color: "from-orange-400 to-red-600" },
  { id: "seven", icon: "7️⃣", imageSrc: "/symbols/fruit-blaze-deluxe/gold_7.png", label: "Золотая 7", multiplier3: 4.5, multiplier4: 15, multiplier5: 50, color: "from-amber-400 to-yellow-600" },
  { id: "watermelon", icon: "🍉", imageSrc: "/symbols/fruit-blaze-deluxe/watermelon.png", label: "Арбуз", multiplier3: 3, multiplier4: 9, multiplier5: 28, color: "from-emerald-400 to-green-600" },
  { id: "star", icon: "⭐", imageSrc: "/symbols/fruit-blaze-deluxe/star_scatter.png", label: "Золотая звезда", multiplier3: 3, multiplier4: 12, multiplier5: 40, color: "from-yellow-300 to-amber-500" },
  { id: "grapes", icon: "🍇", imageSrc: "/symbols/fruit-blaze-deluxe/grapes.png", label: "Виноград", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-purple-400 to-violet-700" },
  { id: "cherry", icon: "🍒", imageSrc: "/symbols/fruit-blaze-deluxe/cherries.png", label: "Вишня", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-rose-500 to-red-700" },
  { id: "lemon", icon: "🍋", imageSrc: "/symbols/fruit-blaze-deluxe/lemon.png", label: "Лимон", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-yellow-300 to-amber-400" },
];

const FRUIT_SYMBOLS: SlotSymbol[] = [
  { id: "fire7", icon: "🔥", label: "Огонь Wild", multiplier3: 6, multiplier4: 20, multiplier5: 70, isWild: true, color: "from-orange-400 to-red-600" },
  { id: "seven", icon: "7️⃣", label: "Золотая 7", multiplier3: 4.5, multiplier4: 15, multiplier5: 50, color: "from-amber-400 to-yellow-600" },
  { id: "watermelon", icon: "🍉", label: "Арбуз", multiplier3: 3, multiplier4: 9, multiplier5: 28, color: "from-emerald-400 to-green-600" },
  { id: "star", icon: "⭐", label: "Звезда Scatter", multiplier3: 3, multiplier4: 12, multiplier5: 40, isScatter: true, color: "from-yellow-300 to-amber-500" },
  { id: "grapes", icon: "🍇", label: "Виноград", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-purple-400 to-violet-700" },
  { id: "cherry", icon: "🍒", label: "Вишня", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-rose-500 to-red-700" },
  { id: "lemon", icon: "🍋", label: "Лимон", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-yellow-300 to-amber-400" },
];

const DRAGON_SYMBOLS: SlotSymbol[] = [
  { id: "dragon", icon: "🐉", imageSrc: "/symbols/dragons-fortune/dragon.png", label: "Дракон Wild", multiplier3: 6, multiplier4: 25, multiplier5: 90, isWild: true, color: "from-red-500 to-amber-500" },
  { id: "lantern", icon: "🏮", imageSrc: "/symbols/dragons-fortune/lantern.png", label: "Императорский фонарь", multiplier3: 4, multiplier4: 14, multiplier5: 45, color: "from-rose-500 to-red-700" },
  { id: "coin", icon: "🪙", imageSrc: "/symbols/dragons-fortune/coin.png", label: "Золотая монета", multiplier3: 3, multiplier4: 10, multiplier5: 32, color: "from-amber-400 to-yellow-600" },
  { id: "pearl", icon: "🔮", imageSrc: "/symbols/dragons-fortune/pearl.png", label: "Магическая сфера", multiplier3: 3, multiplier4: 12, multiplier5: 42, isScatter: true, color: "from-sky-400 to-indigo-600" },
  { id: "fan", icon: "🪭", imageSrc: "/symbols/dragons-fortune/fan.png", label: "Красный веер", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-orange-400 to-rose-600" },
  { id: "ingot", icon: "🏆", imageSrc: "/symbols/dragons-fortune/ingot.png", label: "Кубок сокровищ", multiplier3: 1.5, multiplier4: 4.5, multiplier5: 14, color: "from-yellow-400 to-amber-600" },
  { id: "bamboo", icon: "🎋", imageSrc: "/symbols/dragons-fortune/bamboo.png", label: "Бамбук удачи", multiplier3: 1, multiplier4: 3, multiplier5: 9, color: "from-emerald-400 to-green-700" },
];

const COSMIC_CUBES_SYMBOLS: SlotSymbol[] = [
  { id: "cube", icon: "🧊", imageSrc: "/symbols/cosmic-cubes/cosmic_cube.png", label: "Космический куб (SCATTER)", multiplier3: 6, multiplier4: 22, multiplier5: 85, isScatter: true, color: "from-cyan-400 to-blue-600" },
  { id: "planet", icon: "🪐", imageSrc: "/symbols/cosmic-cubes/saturn.png", label: "Сатурн", multiplier3: 4, multiplier4: 14, multiplier5: 48, color: "from-violet-400 to-purple-700" },
  { id: "rocket", icon: "🚀", imageSrc: "/symbols/cosmic-cubes/rocket.png", label: "Ракета", multiplier3: 3.5, multiplier4: 11, multiplier5: 36, color: "from-sky-400 to-indigo-600" },
  { id: "comet", icon: "☄️", imageSrc: "/symbols/cosmic-cubes/comet_scatter.png", label: "Комета", multiplier3: 3, multiplier4: 10, multiplier5: 32, color: "from-amber-400 to-orange-600" },
  { id: "galaxy", icon: "🌌", imageSrc: "/symbols/cosmic-cubes/galaxy.png", label: "Галактика", multiplier3: 2, multiplier4: 6, multiplier5: 20, color: "from-indigo-500 to-fuchsia-600" },
  { id: "moon", icon: "🌙", imageSrc: "/symbols/cosmic-cubes/moon.png", label: "Луна", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-slate-300 to-blue-500" },
  { id: "spark", icon: "✨", imageSrc: "/symbols/cosmic-cubes/star_dust.png", label: "Звёздная пыль", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-yellow-300 to-amber-500" },
];

const COSMIC_SYMBOLS: SlotSymbol[] = [
  { id: "cube", icon: "🧊", label: "Космический куб (SCATTER)", multiplier3: 6, multiplier4: 22, multiplier5: 85, isScatter: true, color: "from-cyan-400 to-blue-600" },
  { id: "planet", icon: "🪐", label: "Сатурн", multiplier3: 4, multiplier4: 14, multiplier5: 48, color: "from-violet-400 to-purple-700" },
  { id: "rocket", icon: "🚀", label: "Ракета", multiplier3: 3.5, multiplier4: 11, multiplier5: 36, color: "from-sky-400 to-indigo-600" },
  { id: "comet", icon: "☄️", label: "Комета", multiplier3: 3, multiplier4: 10, multiplier5: 32, color: "from-amber-400 to-orange-600" },
  { id: "galaxy", icon: "🌌", label: "Галактика", multiplier3: 2, multiplier4: 6, multiplier5: 20, color: "from-indigo-500 to-fuchsia-600" },
  { id: "moon", icon: "🌙", label: "Луна", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-slate-300 to-blue-500" },
  { id: "spark", icon: "✨", label: "Звёздная пыль", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-yellow-300 to-amber-500" },
];

const ATLANTIS_SYMBOLS: SlotSymbol[] = [
  { id: "trident", icon: "🔱", label: "Посейдон Wild", multiplier3: 6, multiplier4: 24, multiplier5: 85, isWild: true, color: "from-sky-400 to-blue-700" },
  { id: "crown", icon: "👑", label: "Корона Атлантиды", multiplier3: 4, multiplier4: 14, multiplier5: 48, color: "from-amber-400 to-yellow-600" },
  { id: "shell", icon: "🐚", label: "Жемчужная раковина", multiplier3: 3, multiplier4: 10, multiplier5: 32, color: "from-cyan-300 to-teal-600" },
  { id: "pearl", icon: "🫧", label: "Морской Scatter", multiplier3: 3, multiplier4: 12, multiplier5: 40, isScatter: true, color: "from-blue-400 to-indigo-600" },
  { id: "octopus", icon: "🐙", label: "Осьминог", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-purple-400 to-pink-600" },
  { id: "anchor", icon: "⚓", label: "Золотой якорь", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-slate-300 to-sky-600" },
  { id: "wave", icon: "🌊", label: "Волна", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-cyan-400 to-blue-500" },
];

const PHARAOH_SYMBOLS: SlotSymbol[] = [
  { id: "pharaoh", icon: "🏺", label: "Сокровище фараона Wild", multiplier3: 6, multiplier4: 22, multiplier5: 80, isWild: true, color: "from-amber-400 to-yellow-700" },
  { id: "eye", icon: "👁️", label: "Око Гора", multiplier3: 4.5, multiplier4: 15, multiplier5: 50, color: "from-sky-400 to-amber-500" },
  { id: "scarab", icon: "🪲", label: "Золотой скарабей", multiplier3: 3, multiplier4: 10, multiplier5: 34, color: "from-emerald-400 to-teal-600" },
  { id: "pyramid", icon: "🔺", label: "Пирамида Scatter", multiplier3: 3, multiplier4: 12, multiplier5: 42, isScatter: true, color: "from-yellow-400 to-orange-600" },
  { id: "ankh", icon: "☥", label: "Анкх", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-amber-300 to-orange-500" },
  { id: "sun", icon: "☀️", label: "Солнце Ра", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-yellow-300 to-amber-500" },
  { id: "scroll", icon: "📜", label: "Папирус", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-orange-300 to-amber-600" },
];

const WILD_WEST_SYMBOLS: SlotSymbol[] = [
  { id: "badge", icon: "⭐", label: "Шериф Wild", multiplier3: 6, multiplier4: 22, multiplier5: 80, isWild: true, color: "from-amber-400 to-yellow-600" },
  { id: "hat", icon: "🤠", label: "Ковбой", multiplier3: 4, multiplier4: 14, multiplier5: 46, color: "from-orange-400 to-amber-700" },
  { id: "money", icon: "💰", label: "Мешок золота", multiplier3: 3.5, multiplier4: 11, multiplier5: 35, color: "from-yellow-400 to-emerald-600" },
  { id: "dynamite", icon: "🧨", label: "Динамит Scatter", multiplier3: 3, multiplier4: 12, multiplier5: 40, isScatter: true, color: "from-red-500 to-orange-600" },
  { id: "horse", icon: "🐎", label: "Мустанг", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-amber-500 to-stone-700" },
  { id: "cactus", icon: "🌵", label: "Кактус", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-emerald-400 to-green-700" },
  { id: "horseshoe", icon: "🧲", label: "Подкова удачи", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-sky-400 to-slate-600" },
];

export const GAMES: GameItem[] = [
  {
    slug: "starlight-gems",
    title: "Starlight Gems",
    provider: "Gameru Originals",
    categories: ["Популярные", "Новые", "Джекпот"],
    rtp: "96.8%",
    volatility: "Высокая",
    tag: "NEW",
    accentFrom: "#060414",
    accentVia: "#4c1d95",
    accentTo: "#06b6d4",
    badgeColor: "from-[#8b5cf6] via-[#06b6d4] to-[#fbbf24]",
    heroGlyph: "✨",
    secondaryGlyphs: ["💎", "⭐"],
    description:
      "Космический слот 5×3 на 20 линий: сияющие самоцветы, звёздные множители STARLIGHT (×2–×15) и 10 Бесплатных вращений с накопительным множителем.",
    jackpotPool: "14 900 000 ₽",
    symbols: COSMIC_CUBES_SYMBOLS,
  },
  {
    slug: "inferno-joker",
    title: "Inferno Joker",
    provider: "Gameru Originals",
    categories: ["Популярные", "Новые", "Классика"],
    rtp: "96.7%",
    volatility: "Высокая",
    tag: "HOT",
    accentFrom: "#120403",
    accentVia: "#991b1b",
    accentTo: "#ff9900",
    badgeColor: "from-[#ff3b1f] via-[#ff9900] to-[#facc15]",
    heroGlyph: "🃏",
    secondaryGlyphs: ["🔥", "7️⃣"],
    description:
      "Огненный классический слот 5×3 на 15 линий: Огненные Джокеры с множителями ×2/×3/×5 и серия бесплатных INFERNO RESPIN.",
    jackpotPool: "13 600 000 ₽",
    symbols: FRUIT_BLAZE_SYMBOLS,
  },
  {
    slug: "viking-valhalla",
    title: "Viking Valhalla",
    provider: "Gameru Originals",
    categories: ["Популярные", "Новые", "Джекпот"],
    rtp: "96.8%",
    volatility: "Высокая",
    tag: "NEW",
    accentFrom: "#040814",
    accentVia: "#0b272c",
    accentTo: "#d97706",
    badgeColor: "from-emerald-400 via-teal-300 to-amber-400",
    heroGlyph: "⚔️",
    secondaryGlyphs: ["🛡️", "⚡"],
    description:
      "Скандинавский слот 5×3 на 20 линий под северным сиянием: ловите 3+ Врат Вальхаллы для 10 Free Spins со Sticky Wild и множителем до ×15.",
    jackpotPool: "16 200 000 ₽",
    symbols: DRAGON_SYMBOLS,
  },
  {
    slug: "diamond-rush-pro",
    title: "Diamond Rush Pro",
    provider: "Gameru Originals",
    categories: ["Популярные", "Новые", "Джекпот"],
    rtp: "96.9%",
    volatility: "Высокая",
    tag: "NEW",
    accentFrom: "#030916",
    accentVia: "#0c2d57",
    accentTo: "#06b6d4",
    badgeColor: "from-cyan-400 via-sky-400 to-amber-300",
    heroGlyph: "💎",
    secondaryGlyphs: ["⛏️", "✨"],
    description:
      "Кристальная шахта 5×3 на 20 линий: собирайте алмазы в шкалу Diamond Rush и запускайте 10 Free Spins с растущим множителем до ×25 и липкими PRO Алмазами.",
    jackpotPool: "15 800 000 ₽",
    symbols: NEON_TREASURES_SYMBOLS,
  },
  {
    slug: "lucky-clover-777",
    title: "Lucky Clover 777",
    provider: "Gameru Originals",
    categories: ["Популярные", "Новые", "Классика"],
    rtp: "96.8%",
    volatility: "Средняя",
    tag: "NEW",
    accentFrom: "#032215",
    accentVia: "#065f46",
    accentTo: "#eab308",
    badgeColor: "from-emerald-400 via-lime-300 to-amber-400",
    heroGlyph: "🍀",
    secondaryGlyphs: ["7️⃣", "🔔"],
    description:
      "Ирландская классика 5×3 с расширяющимся 4-листным клевером WILD на 2, 3 и 4 барабанах и серией автоматических RESPIN.",
    jackpotPool: "9 450 000 ₽",
    symbols: FRUIT_BLAZE_SYMBOLS,
  },
  {
    slug: "aztec-emerald",
    title: "Aztec Emerald",
    provider: "Gameru Originals",
    categories: ["Популярные", "Новые", "Джекпот"],
    rtp: "96.6%",
    volatility: "Высокая",
    tag: "NEW",
    accentFrom: "#042f2e",
    accentVia: "#065f46",
    accentTo: "#d97706",
    badgeColor: "from-emerald-400 via-teal-400 to-amber-400",
    heroGlyph: "💎",
    secondaryGlyphs: ["☀️", "🗿"],
    description:
      "Древний храм Ацтеков и сокровища изумрудов: 5×3, 20 линий выплат, Золотая маска WILD и 10 бесплатных вращений с множителем ×2.",
    jackpotPool: "11 250 000 ₽",
    symbols: PHARAOH_SYMBOLS,
  },
  {
    slug: "cyber-spin-2077",
    title: "Cyber Spin 2077",
    provider: "CyberPlay",
    categories: ["Популярные", "Новые", "Джекпот"],
    rtp: "96.7%",
    volatility: "Высокая",
    tag: "NEW",
    accentFrom: "#050816",
    accentVia: "#1e0b36",
    accentTo: "#ff0055",
    badgeColor: "from-yellow-300 via-cyan-400 to-pink-500",
    heroGlyph: "🎡",
    secondaryGlyphs: ["⚡", "💎"],
    description:
      "Киберпанк неоновое Колесо Фортуны с 12 секторами, режимом 2x OVERCLOCK и джекпотом до 25x (50x в Overclock).",
    jackpotPool: "12 400 000 ₽",
    symbols: NEON_TREASURES_SYMBOLS,
  },
  {
    slug: "book-of-gameru",
    title: "Book of Gameru",
    provider: "Gameru Originals",
    categories: ["Популярные", "Джекпот"],
    rtp: "96.8%",
    volatility: "Высокая",
    tag: "HOT",
    accentFrom: "#1e3a8a",
    accentVia: "#312e81",
    accentTo: "#b45309",
    badgeColor: "from-amber-400 to-orange-500",
    heroGlyph: "📖",
    secondaryGlyphs: ["👑", "💎"],
    description: "Легендарная золотая книга GAMERU с расширяющимися символами и крупными множителями на барабанах 5×3.",
    jackpotPool: "14 850 000 ₽",
    symbols: BOOK_OF_GAMERU_SYMBOLS,
  },
  {
    slug: "neon-treasures",
    title: "Neon Treasures",
    provider: "CyberPlay",
    categories: ["Популярные", "Новые", "Megaways"],
    rtp: "95.98%",
    volatility: "Высокая",
    tag: "NEW",
    accentFrom: "#0e7490",
    accentVia: "#4c1d95",
    accentTo: "#be185d",
    badgeColor: "from-cyan-400 to-fuchsia-500",
    heroGlyph: "💠",
    secondaryGlyphs: ["⚡", "7️⃣"],
    description: "Собирайте неоновые сокровища в огнях киберпанка и активируйте каскадные множители.",
    jackpotPool: "8 620 000 ₽",
    symbols: NEON_TREASURES_SYMBOLS,
  },
  {
    slug: "fruit-blaze-deluxe",
    title: "Fruit Blaze Deluxe",
    provider: "SolarSpin",
    categories: ["Популярные", "Классика"],
    rtp: "96.5%",
    volatility: "Средняя",
    tag: "HOT",
    accentFrom: "#991b1b",
    accentVia: "#c2410c",
    accentTo: "#d97706",
    badgeColor: "from-orange-400 to-red-500",
    heroGlyph: "🍒",
    secondaryGlyphs: ["🔥", "7️⃣"],
    description: "Огненная современная версия классического фруктового слота с частыми комбинациями.",
    symbols: FRUIT_BLAZE_SYMBOLS,
  },
  {
    slug: "cosmic-cubes",
    title: "Cosmic Cubes",
    provider: "Nova Gaming",
    categories: ["Новые", "Megaways"],
    rtp: "96.9%",
    volatility: "Высокая",
    tag: "NEW",
    accentFrom: "#0f172a",
    accentVia: "#1d4ed8",
    accentTo: "#7e22ce",
    badgeColor: "from-sky-400 to-indigo-500",
    heroGlyph: "🧊",
    secondaryGlyphs: ["🪐", "🚀"],
    description: "Соединяйте межгалактические энергокубы и умножайте выигрыши до космических высот.",
    symbols: COSMIC_CUBES_SYMBOLS,
  },
  {
    slug: "dragons-fortune",
    title: "Dragon's Fortune",
    provider: "Imperium Slots",
    categories: ["Популярные", "Джекпот"],
    rtp: "96.7%",
    volatility: "Высокая",
    tag: "JACKPOT",
    accentFrom: "#7f1d1d",
    accentVia: "#9a3412",
    accentTo: "#ca8a04",
    badgeColor: "from-red-500 to-amber-400",
    heroGlyph: "🐉",
    secondaryGlyphs: ["🏮", "🪙"],
    description: "Пробудите сокровища золотого дракона! Wild-драконы и прогрессивный джекпот ждут вас.",
    jackpotPool: "31 290 000 ₽",
    symbols: DRAGON_SYMBOLS,
  },
  {
    slug: "atlantis-slots",
    title: "Atlantis Thunder",
    provider: "AquaReel",
    categories: ["Популярные", "Megaways"],
    rtp: "96.4%",
    volatility: "Высокая",
    accentFrom: "#0c4a6e",
    accentVia: "#0369a1",
    accentTo: "#0f766e",
    badgeColor: "from-cyan-400 to-blue-500",
    heroGlyph: "🔱",
    secondaryGlyphs: ["🐚", "🌊"],
    description: "Откройте тайные сокровища затонувшей Атлантиды с трезубцем Посейдона.",
    symbols: ATLANTIS_SYMBOLS,
  },
  {
    slug: "pharaohs-riches",
    title: "Pharaoh's Riches",
    provider: "Golden Sands",
    categories: ["Популярные", "Классика", "Джекпот"],
    rtp: "96.6%",
    volatility: "Высокая",
    tag: "JACKPOT",
    accentFrom: "#78350f",
    accentVia: "#b45309",
    accentTo: "#1e3a8a",
    badgeColor: "from-amber-400 to-yellow-600",
    heroGlyph: "🏺",
    secondaryGlyphs: ["👁️", "🔺"],
    description: "Сломайте золотую печать древних пирамид и завладейте богатствами фараонов.",
    jackpotPool: "9 540 000 ₽",
    symbols: PHARAOH_SYMBOLS,
  },
  {
    slug: "wild-west-wonders",
    title: "Wild West Wonders",
    provider: "Frontier Studio",
    categories: ["Популярные", "Megaways"],
    rtp: "96.51%",
    volatility: "Низкая",
    tag: "HOT",
    accentFrom: "#7c2d12",
    accentVia: "#92400e",
    accentTo: "#451a03",
    badgeColor: "from-amber-500 to-red-600",
    heroGlyph: "🤠",
    secondaryGlyphs: ["💰", "⭐"],
    description:
      "5×3 слот с 40 линиями выплат, множителями WILD 2x/3x/5x, залипающими WILD в FREESPIN, гарантией 10x и макс. выигрышем 10 000x.",
    symbols: WILD_WEST_SYMBOLS,
  },
  {
    slug: "golden-olympus",
    title: "Golden Olympus",
    provider: "Mythos Play",
    categories: ["Популярные", "Джекпот", "Megaways"],
    rtp: "96.5%",
    volatility: "Высокая",
    tag: "VIP",
    accentFrom: "#1e3a8a",
    accentVia: "#4338ca",
    accentTo: "#ca8a04",
    badgeColor: "from-yellow-400 to-blue-500",
    heroGlyph: "⚡",
    secondaryGlyphs: ["👑", "🏆"],
    description: "Ловите молнии Зевса с вершины Олимпа и получайте мгновенные множители до 500x.",
    jackpotPool: "21 500 000 ₽",
    symbols: DEFAULT_BOOK_SYMBOLS,
  },
  {
    slug: "cyber-spin-2077",
    title: "Cyber Spin 2077",
    provider: "CyberPlay",
    categories: ["Новые"],
    rtp: "97.0%",
    volatility: "Средняя",
    tag: "NEW",
    accentFrom: "#0f172a",
    accentVia: "#0284c7",
    accentTo: "#9333ea",
    badgeColor: "from-sky-400 to-purple-500",
    heroGlyph: "🤖",
    secondaryGlyphs: ["⚡", "💠"],
    description: "Высокотехнологичные барабаны неонового мегаполиса и бесконечные бонусные вращения.",
    symbols: NEON_SYMBOLS,
  },
  {
    slug: "aztec-emerald",
    title: "Aztec Emerald",
    provider: "JungleReel",
    categories: ["Классика", "Джекпот"],
    rtp: "96.3%",
    volatility: "Средняя",
    accentFrom: "#064e3b",
    accentVia: "#047857",
    accentTo: "#ca8a04",
    badgeColor: "from-emerald-400 to-amber-400",
    heroGlyph: "🗿",
    secondaryGlyphs: ["💎", "☀️"],
    description: "Отыщите древние сокровища ацтеков в изумрудном храме джунглей.",
    symbols: PHARAOH_SYMBOLS,
  },
  {
    slug: "lucky-clover-777",
    title: "Lucky Clover 777",
    provider: "SolarSpin",
    categories: ["Классика"],
    rtp: "96.2%",
    volatility: "Низкая",
    accentFrom: "#14532d",
    accentVia: "#15803d",
    accentTo: "#eab308",
    badgeColor: "from-green-400 to-yellow-400",
    heroGlyph: "🍀",
    secondaryGlyphs: ["7️⃣", "🪙"],
    description: "Четырёхлистный клевер и счастливые семёрки 777 для стабильных и ярких выигрышей.",
    symbols: FRUIT_SYMBOLS,
  },
  {
    slug: "lightning-blackjack",
    title: "Lightning Blackjack",
    provider: "Gameru Table",
    categories: ["Live Казино"],
    rtp: "99.1%",
    volatility: "Низкая",
    tag: "CLASSIC",
    accentFrom: "#0f172a",
    accentVia: "#1e3a8a",
    accentTo: "#0284c7",
    badgeColor: "from-sky-400 to-blue-600",
    heroGlyph: "🃏",
    secondaryGlyphs: ["⚡", "♠️"],
    description: "Живой блэкджек с единой выплатой 2x за любую победу, профессиональными дилерами и мгновенными расчётами.",
    symbols: NEON_SYMBOLS,
  },
  {
    slug: "diamond-rush-pro",
    title: "Diamond Rush Pro",
    provider: "Nova Gaming",
    categories: ["Джекпот", "Новые"],
    rtp: "96.7%",
    volatility: "Высокая",
    tag: "JACKPOT",
    accentFrom: "#1e3a8a",
    accentVia: "#0369a1",
    accentTo: "#06b6d4",
    badgeColor: "from-cyan-300 to-blue-500",
    heroGlyph: "💎",
    secondaryGlyphs: ["✨", "👑"],
    description: "Бриллиантовые каскады и золотые бонусные раунды для по-настоящему крупных побед.",
    jackpotPool: "17 430 000 ₽",
    symbols: DEFAULT_BOOK_SYMBOLS,
  },
  {
    slug: "viking-valhalla",
    title: "Viking Valhalla",
    provider: "Nordic Forge",
    categories: ["Megaways", "Популярные"],
    rtp: "96.6%",
    volatility: "Высокая",
    accentFrom: "#1e293b",
    accentVia: "#334155",
    accentTo: "#0284c7",
    badgeColor: "from-sky-400 to-amber-400",
    heroGlyph: "⚔️",
    secondaryGlyphs: ["🛡️", "⚡"],
    description: "Покорите золото Вальхаллы вместе с бесстрашными викингами северных морей.",
    symbols: ATLANTIS_SYMBOLS,
  },
  {
    slug: "inferno-joker",
    title: "Inferno Joker",
    provider: "SolarSpin",
    categories: ["Классика", "Популярные"],
    rtp: "96.4%",
    volatility: "Высокая",
    tag: "HOT",
    accentFrom: "#450a0a",
    accentVia: "#b91c1c",
    accentTo: "#f59e0b",
    badgeColor: "from-red-500 to-yellow-400",
    heroGlyph: "🃏",
    secondaryGlyphs: ["🔥", "⭐"],
    description: "Ощутите адреналин каждого вращения с огненной функцией Re-Spin от Джокера.",
    symbols: FRUIT_SYMBOLS,
  },
  {
    slug: "starlight-gems",
    title: "Starlight Gems",
    provider: "Mythos Play",
    categories: ["Новые", "Megaways"],
    rtp: "96.9%",
    volatility: "Средняя",
    tag: "NEW",
    accentFrom: "#3b0764",
    accentVia: "#6d28d9",
    accentTo: "#0284c7",
    badgeColor: "from-fuchsia-400 to-sky-400",
    heroGlyph: "🌟",
    secondaryGlyphs: ["🔮", "💎"],
    description: "Собирайте драгоценные кристаллы под звёздным небом и запускайте бонус звёздного дождя.",
    symbols: COSMIC_SYMBOLS,
  },
];

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: "golden-olympus-hero",
    badge: "ХИТ • 6×5 PAY ANYWHERE",
    title: "GOLDEN OLYMPUS",
    highlight: "15 FREE SPINS И МОЛНИИ ДО 100x",
    subtitle:
      "Сетка 6×5, каскады Tumble и молнии Зевса с накопительным множителем в обновлённом флагманском слоте GAMERU.",
    ctaLabel: "ИГРАТЬ",
    gameSlug: "golden-olympus",
    ctaHref: "/game/golden-olympus",
    coverLabel: "6×5 PAY ANYWHERE",
    gradient: "from-[#0a1738] via-[#1c154a] to-[#3b2108]",
    accentGlow: "from-amber-400/30 via-sky-500/20 to-transparent",
    emblem: "⚡",
    stats: [
      { label: "Сетка", value: "6×5 Tumble" },
      { label: "Множитель", value: "до 100x" },
      { label: "Бонус", value: "15 Free Spins" },
    ],
  },
  {
    id: "starter-deposit-bonus",
    badge: "ДЕПОЗИТНЫЕ БОНУСЫ • ЭТАПЫ",
    title: "БОНУС НА 1-Й ДЕПОЗИТ",
    highlight: "100% + 70 ФРИСПИНОВ",
    subtitle:
      "Поэтапная система бонусов GAMERU: 100% + 70 FS на 1-й депозит, 120% + 100 FS на 2-й и 130% + 120 FS на 3-й.",
    ctaLabel: "К БОНУСАМ",
    gameSlug: "book-of-gameru",
    ctaHref: "/bonuses",
    coverLabel: "1-Й ДЕПОЗИТ",
    gradient: "from-[#0f1d40] via-[#1b1448] to-[#451f0a]",
    accentGlow: "from-amber-400/25 via-yellow-500/20 to-transparent",
    emblem: "🎁",
    stats: [
      { label: "1-й депозит", value: "100% + 70 FS" },
      { label: "2-й депозит", value: "120% + 100 FS" },
      { label: "3-й депозит", value: "130% + 120 FS" },
    ],
  },
  {
    id: "book-of-gameru-hero",
    badge: "ЭКСКЛЮЗИВ • GAMERU ORIGINALS",
    title: "BOOK OF GAMERU",
    highlight: "10 FREE SPINS + РАСШИРЯЮЩИЙСЯ СИМВОЛ",
    subtitle:
      "Поймайте 3 Золотые книги, выберите специальный расширяющийся символ и открывайте крупные комбинации на барабанах 5×3.",
    ctaLabel: "ИГРАТЬ",
    gameSlug: "book-of-gameru",
    ctaHref: "/game/book-of-gameru",
    coverLabel: "5×3 ВИДЕОСЛОТ",
    gradient: "from-[#16153f] via-[#2b144f] to-[#4a220b]",
    accentGlow: "from-amber-400/30 via-purple-500/20 to-transparent",
    emblem: "📖",
    stats: [
      { label: "RTP", value: "96.8%" },
      { label: "Бонус", value: "10 Free Spins" },
      { label: "Макс. выигрыш", value: "10,000x" },
    ],
  },
  {
    id: "cosmic-cubes-hero",
    badge: "ОБНОВЛЕНИЕ • STICKY WILD",
    title: "COSMIC CUBES",
    highlight: "7 FREE SPINS + ЛИПКИЕ КУБЫ",
    subtitle:
      "Ловите 3+ Космических куба для запуска 7 бесплатных вращений с расширяющимся символом и липкими Wild-кубами.",
    ctaLabel: "ИГРАТЬ",
    gameSlug: "cosmic-cubes",
    ctaHref: "/game/cosmic-cubes",
    coverLabel: "STICKY WILD",
    gradient: "from-[#061c3b] via-[#1b1a5c] to-[#3b0f4e]",
    accentGlow: "from-cyan-400/30 via-indigo-500/25 to-transparent",
    emblem: "🧊",
    stats: [
      { label: "RTP", value: "96.9%" },
      { label: "Бонус", value: "7 Free Spins" },
      { label: "Механика", value: "Sticky Wild" },
    ],
  },
];

export const INITIAL_TOP_WINNERS: TopWinner[] = [
  { id: "w1", nickname: "Alex_777", gameTitle: "Book of Gameru", gameSlug: "book-of-gameru", amount: 245000, timeAgo: "только что", avatarBg: "from-amber-400 to-orange-500" },
  { id: "w2", nickname: "Elena_VIP", gameTitle: "Dragon's Fortune", gameSlug: "dragons-fortune", amount: 482050, timeAgo: "1 мин", avatarBg: "from-sky-400 to-blue-600" },
  { id: "w3", nickname: "Dmitry_RU", gameTitle: "Neon Treasures", gameSlug: "neon-treasures", amount: 118000, timeAgo: "2 мин", avatarBg: "from-fuchsia-500 to-purple-600" },
  { id: "w4", nickname: "Maxim_X", gameTitle: "Pharaoh's Riches", gameSlug: "pharaohs-riches", amount: 94025, timeAgo: "3 мин", avatarBg: "from-emerald-400 to-teal-600" },
];

export const SIMULATED_NICKNAMES = [
  "Sergey_90",
  "Anna_VIP",
  "Artem_777",
  "Igor_Pro",
  "Maria_Gold",
  "Vlad_X",
  "Denis_Win",
  "Olga_Star",
];

export const GAME_CATEGORIES: ("Все" | GameCategory)[] = [
  "Все",
  "Популярные",
  "Новые",
  "Megaways",
  "Джекпот",
  "Классика",
  "Live Казино",
];

export const PLAYABLE_CUSTOM_SLUGS = new Set<string>([
  "starlight-gems",
  "inferno-joker",
  "viking-valhalla",
  "diamond-rush-pro",
  "lucky-clover-777",
  "aztec-emerald",
  "cyber-spin-2077",
  "book-of-gameru",
  "neon-treasures",
  "fruit-blaze-deluxe",
  "cosmic-cubes",
  "dragons-fortune",
  "wild-west-wonders",
  "golden-olympus",
  "lightning-blackjack",
  "atlantis-slots",
  "pharaohs-riches",
]);

export function isGameLocked(game: GameItem): boolean {
  return !PLAYABLE_CUSTOM_SLUGS.has(game.slug);
}

export function getGameBySlug(slug: string): GameItem | undefined {
  return GAMES.find((g) => g.slug === slug);
}
