export type GameCategory =
  | "Populyar"
  | "Yeni"
  | "Megaways"
  | "Jackpot"
  | "Klassik"
  | "Live Casino";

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
  volatility: "Yüksək" | "Orta" | "Aşağı";
  tag?: "HOT" | "NEW" | "JACKPOT" | "LIVE" | "VIP";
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
  { id: "book", icon: "📖", imageSrc: "/symbols/book-of-gameru/book.png", label: "Qızıl Kitab (WILD)", multiplier3: 5, multiplier4: 20, multiplier5: 75, isWild: true, color: "from-amber-400 to-yellow-600" },
  { id: "crown", icon: "👑", imageSrc: "/symbols/book-of-gameru/crown.png", label: "Gameru Tacı", multiplier3: 4, multiplier4: 15, multiplier5: 50, color: "from-yellow-300 to-amber-500" },
  { id: "gem", icon: "💎", imageSrc: "/symbols/book-of-gameru/diamond.png", label: "Mavi Almaz", multiplier3: 3, multiplier4: 10, multiplier5: 35, color: "from-sky-400 to-blue-600" },
  { id: "star", icon: "⭐", imageSrc: "/symbols/book-of-gameru/star.png", label: "Scatter Ulduz", multiplier3: 3, multiplier4: 12, multiplier5: 40, isScatter: true, color: "from-purple-400 to-fuchsia-600" },
  { id: "ring", icon: "💍", imageSrc: "/symbols/book-of-gameru/ring.png", label: "Kral Üzüyü", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-emerald-400 to-teal-600" },
  { id: "ace", icon: "🅰️", imageSrc: "/symbols/book-of-gameru/a.png", label: "A Simvolu", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-rose-400 to-red-600" },
  { id: "king", icon: "🅺", imageSrc: "/symbols/book-of-gameru/k.png", label: "K Simvolu", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-indigo-400 to-blue-700" },
];

const DEFAULT_BOOK_SYMBOLS: SlotSymbol[] = [
  { id: "book", icon: "📖", label: "Qızıl Kitab (WILD)", multiplier3: 5, multiplier4: 20, multiplier5: 75, isWild: true, color: "from-amber-400 to-yellow-600" },
  { id: "crown", icon: "👑", label: "Gameru Tacı", multiplier3: 4, multiplier4: 15, multiplier5: 50, color: "from-yellow-300 to-amber-500" },
  { id: "gem", icon: "💎", label: "Mavi Almaz", multiplier3: 3, multiplier4: 10, multiplier5: 35, color: "from-sky-400 to-blue-600" },
  { id: "star", icon: "⭐", label: "Scatter Ulduz", multiplier3: 3, multiplier4: 12, multiplier5: 40, isScatter: true, color: "from-purple-400 to-fuchsia-600" },
  { id: "ring", icon: "💍", label: "Kral Üzüyü", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-emerald-400 to-teal-600" },
  { id: "ace", icon: "🅰️", label: "A Simvolu", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-rose-400 to-red-600" },
  { id: "king", icon: "🅺", label: "K Simvolu", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-indigo-400 to-blue-700" },
];

const NEON_SYMBOLS: SlotSymbol[] = [
  { id: "wild", icon: "⚡", label: "Neon Wild", multiplier3: 6, multiplier4: 22, multiplier5: 80, isWild: true, color: "from-cyan-400 to-blue-600" },
  { id: "diamond", icon: "💠", label: "Kiber Almaz", multiplier3: 4, multiplier4: 14, multiplier5: 45, color: "from-fuchsia-400 to-purple-600" },
  { id: "seven", icon: "7️⃣", label: "Neon 777", multiplier3: 3.5, multiplier4: 12, multiplier5: 38, color: "from-amber-400 to-orange-500" },
  { id: "scatter", icon: "🌟", label: "Bonus Scatter", multiplier3: 3, multiplier4: 10, multiplier5: 35, isScatter: true, color: "from-yellow-300 to-amber-500" },
  { id: "dice", icon: "🎲", label: "Şans Zəri", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-sky-400 to-indigo-600" },
  { id: "chip", icon: "🪙", label: "Qızıl Fiş", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-amber-300 to-yellow-600" },
  { id: "spade", icon: "♠️", label: "Pika", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-slate-400 to-slate-600" },
];

const FRUIT_SYMBOLS: SlotSymbol[] = [
  { id: "fire7", icon: "🔥", label: "Alov Wild", multiplier3: 6, multiplier4: 20, multiplier5: 70, isWild: true, color: "from-orange-400 to-red-600" },
  { id: "seven", icon: "7️⃣", label: "Qızıl 7", multiplier3: 4.5, multiplier4: 15, multiplier5: 50, color: "from-amber-400 to-yellow-600" },
  { id: "watermelon", icon: "🍉", label: "Qarpız", multiplier3: 3, multiplier4: 9, multiplier5: 28, color: "from-emerald-400 to-green-600" },
  { id: "star", icon: "⭐", label: "Ulduz Scatter", multiplier3: 3, multiplier4: 12, multiplier5: 40, isScatter: true, color: "from-yellow-300 to-amber-500" },
  { id: "grapes", icon: "🍇", label: "Üzüm", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-purple-400 to-violet-700" },
  { id: "cherry", icon: "🍒", label: "Albalı", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-rose-500 to-red-700" },
  { id: "lemon", icon: "🍋", label: "Limon", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-yellow-300 to-amber-400" },
];

const DRAGON_SYMBOLS: SlotSymbol[] = [
  { id: "dragon", icon: "🐉", label: "Əjdaha Wild", multiplier3: 6, multiplier4: 25, multiplier5: 90, isWild: true, color: "from-red-500 to-amber-500" },
  { id: "lantern", icon: "🏮", label: "İmperator Fənəri", multiplier3: 4, multiplier4: 14, multiplier5: 45, color: "from-rose-500 to-red-700" },
  { id: "coin", icon: "🪙", label: "Qızıl Sikkə", multiplier3: 3, multiplier4: 10, multiplier5: 32, color: "from-amber-400 to-yellow-600" },
  { id: "pearl", icon: "🔮", label: "Sehirli Kürə", multiplier3: 3, multiplier4: 12, multiplier5: 42, isScatter: true, color: "from-sky-400 to-indigo-600" },
  { id: "fan", icon: "🪭", label: "Qırmızı Yelpik", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-orange-400 to-rose-600" },
  { id: "ingot", icon: "🏆", label: "Xəzinə Kuboku", multiplier3: 1.5, multiplier4: 4.5, multiplier5: 14, color: "from-yellow-400 to-amber-600" },
  { id: "bamboo", icon: "🎋", label: "Şans Bambuku", multiplier3: 1, multiplier4: 3, multiplier5: 9, color: "from-emerald-400 to-green-700" },
];

const COSMIC_SYMBOLS: SlotSymbol[] = [
  { id: "cube", icon: "🧊", label: "Kosmik Kub Wild", multiplier3: 6, multiplier4: 22, multiplier5: 85, isWild: true, color: "from-cyan-400 to-blue-600" },
  { id: "planet", icon: "🪐", label: "Saturn", multiplier3: 4, multiplier4: 14, multiplier5: 48, color: "from-violet-400 to-purple-700" },
  { id: "rocket", icon: "🚀", label: "Raket", multiplier3: 3.5, multiplier4: 11, multiplier5: 36, color: "from-sky-400 to-indigo-600" },
  { id: "comet", icon: "☄️", label: "Kometa Scatter", multiplier3: 3, multiplier4: 12, multiplier5: 40, isScatter: true, color: "from-amber-400 to-orange-600" },
  { id: "galaxy", icon: "🌌", label: "Qalaktika", multiplier3: 2, multiplier4: 6, multiplier5: 20, color: "from-indigo-500 to-fuchsia-600" },
  { id: "moon", icon: "🌙", label: "Ay", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-slate-300 to-blue-500" },
  { id: "spark", icon: "✨", label: "Ulduz Tozu", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-yellow-300 to-amber-500" },
];

const ATLANTIS_SYMBOLS: SlotSymbol[] = [
  { id: "trident", icon: "🔱", label: "Poseydon Wild", multiplier3: 6, multiplier4: 24, multiplier5: 85, isWild: true, color: "from-sky-400 to-blue-700" },
  { id: "crown", icon: "👑", label: "Atlantis Tacı", multiplier3: 4, multiplier4: 14, multiplier5: 48, color: "from-amber-400 to-yellow-600" },
  { id: "shell", icon: "🐚", label: "İnci Balıqqulağı", multiplier3: 3, multiplier4: 10, multiplier5: 32, color: "from-cyan-300 to-teal-600" },
  { id: "pearl", icon: "🫧", label: "Dəniz Scatter", multiplier3: 3, multiplier4: 12, multiplier5: 40, isScatter: true, color: "from-blue-400 to-indigo-600" },
  { id: "octopus", icon: "🐙", label: "Ahtapot", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-purple-400 to-pink-600" },
  { id: "anchor", icon: "⚓", label: "Qızıl Lövbər", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-slate-300 to-sky-600" },
  { id: "wave", icon: "🌊", label: "Dalğa", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-cyan-400 to-blue-500" },
];

const PHARAOH_SYMBOLS: SlotSymbol[] = [
  { id: "pharaoh", icon: "🏺", label: "Firon Xəzinəsi Wild", multiplier3: 6, multiplier4: 22, multiplier5: 80, isWild: true, color: "from-amber-400 to-yellow-700" },
  { id: "eye", icon: "👁️", label: "Horusun Gözü", multiplier3: 4.5, multiplier4: 15, multiplier5: 50, color: "from-sky-400 to-amber-500" },
  { id: "scarab", icon: "🪲", label: "Qızıl Skarabey", multiplier3: 3, multiplier4: 10, multiplier5: 34, color: "from-emerald-400 to-teal-600" },
  { id: "pyramid", icon: "🔺", label: "Piramida Scatter", multiplier3: 3, multiplier4: 12, multiplier5: 42, isScatter: true, color: "from-yellow-400 to-orange-600" },
  { id: "ankh", icon: "☥", label: "Ankh", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-amber-300 to-orange-500" },
  { id: "sun", icon: "☀️", label: "Ra Günəşi", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-yellow-300 to-amber-500" },
  { id: "scroll", icon: "📜", label: "Papirus", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-orange-300 to-amber-600" },
];

const WILD_WEST_SYMBOLS: SlotSymbol[] = [
  { id: "badge", icon: "⭐", label: "Şerif Wild", multiplier3: 6, multiplier4: 22, multiplier5: 80, isWild: true, color: "from-amber-400 to-yellow-600" },
  { id: "hat", icon: "🤠", label: "Kovboy", multiplier3: 4, multiplier4: 14, multiplier5: 46, color: "from-orange-400 to-amber-700" },
  { id: "money", icon: "💰", label: "Qızıl Kisə", multiplier3: 3.5, multiplier4: 11, multiplier5: 35, color: "from-yellow-400 to-emerald-600" },
  { id: "dynamite", icon: "🧨", label: "Dinamit Scatter", multiplier3: 3, multiplier4: 12, multiplier5: 40, isScatter: true, color: "from-red-500 to-orange-600" },
  { id: "horse", icon: "🐎", label: "Mustanq", multiplier3: 2, multiplier4: 6, multiplier5: 18, color: "from-amber-500 to-stone-700" },
  { id: "cactus", icon: "🌵", label: "Kaktus", multiplier3: 1.5, multiplier4: 4, multiplier5: 12, color: "from-emerald-400 to-green-700" },
  { id: "horseshoe", icon: "🧲", label: "Şans Nalı", multiplier3: 1, multiplier4: 3, multiplier5: 8, color: "from-sky-400 to-slate-600" },
];

export const GAMES: GameItem[] = [
  {
    slug: "book-of-gameru",
    title: "Book of Gameru",
    provider: "Gameru Originals",
    categories: ["Populyar", "Jackpot"],
    rtp: "96.8%",
    volatility: "Yüksək",
    tag: "HOT",
    accentFrom: "#1e3a8a",
    accentVia: "#312e81",
    accentTo: "#b45309",
    badgeColor: "from-amber-400 to-orange-500",
    heroGlyph: "📖",
    secondaryGlyphs: ["👑", "💎"],
    description: "GAMERU-nun əfsanəvi qızıl kitabı ilə 5×3 çarxlarda genişlənən simvollar və böyük multiplikatorlar qazan.",
    jackpotPool: "148,500 AZN",
    symbols: BOOK_OF_GAMERU_SYMBOLS,
  },
  {
    slug: "neon-treasures",
    title: "Neon Treasures",
    provider: "CyberPlay",
    categories: ["Populyar", "Yeni", "Megaways"],
    rtp: "97.1%",
    volatility: "Yüksək",
    tag: "NEW",
    accentFrom: "#0e7490",
    accentVia: "#4c1d95",
    accentTo: "#be185d",
    badgeColor: "from-cyan-400 to-fuchsia-500",
    heroGlyph: "💠",
    secondaryGlyphs: ["⚡", "7️⃣"],
    description: "Kiberpank işıqları altında parlayan neon xəzinələri topla və zəncirvari uduşları aktivləşdir.",
    jackpotPool: "86,200 AZN",
    symbols: NEON_SYMBOLS,
  },
  {
    slug: "fruit-blaze-deluxe",
    title: "Fruit Blaze Deluxe",
    provider: "SolarSpin",
    categories: ["Populyar", "Klassik"],
    rtp: "96.5%",
    volatility: "Orta",
    tag: "HOT",
    accentFrom: "#991b1b",
    accentVia: "#c2410c",
    accentTo: "#d97706",
    badgeColor: "from-orange-400 to-red-500",
    heroGlyph: "🍒",
    secondaryGlyphs: ["🔥", "7️⃣"],
    description: "Klassik meyvə slotunun alovlu müasir versiyası — sürətli fırlanmalar və tez-tez düşən kombinasiyalar.",
    symbols: FRUIT_SYMBOLS,
  },
  {
    slug: "cosmic-cubes",
    title: "Cosmic Cubes",
    provider: "Nova Gaming",
    categories: ["Yeni", "Megaways"],
    rtp: "96.9%",
    volatility: "Yüksək",
    tag: "NEW",
    accentFrom: "#0f172a",
    accentVia: "#1d4ed8",
    accentTo: "#7e22ce",
    badgeColor: "from-sky-400 to-indigo-500",
    heroGlyph: "🧊",
    secondaryGlyphs: ["🪐", "🚀"],
    description: "Qalaktikalararası enerji kublarını birləşdir, kosmik multiplikatorlarla balansı zirvəyə qaldır.",
    symbols: COSMIC_SYMBOLS,
  },
  {
    slug: "dragons-fortune",
    title: "Dragon's Fortune",
    provider: "Imperium Slots",
    categories: ["Populyar", "Jackpot"],
    rtp: "96.7%",
    volatility: "Yüksək",
    tag: "JACKPOT",
    accentFrom: "#7f1d1d",
    accentVia: "#9a3412",
    accentTo: "#ca8a04",
    badgeColor: "from-red-500 to-amber-400",
    heroGlyph: "🐉",
    secondaryGlyphs: ["🏮", "🪙"],
    description: "Qızıl əjdahanın xəzinəsini oyat! Wild əjdahalar və Proqressiv Jackpot şansı səni gözləyir.",
    jackpotPool: "312,900 AZN",
    symbols: DRAGON_SYMBOLS,
  },
  {
    slug: "atlantis-slots",
    title: "Atlantis Slots",
    provider: "AquaReel",
    categories: ["Populyar", "Megaways"],
    rtp: "96.4%",
    volatility: "Orta",
    accentFrom: "#0c4a6e",
    accentVia: "#0369a1",
    accentTo: "#0f766e",
    badgeColor: "from-cyan-400 to-blue-500",
    heroGlyph: "🔱",
    secondaryGlyphs: ["🐚", "🌊"],
    description: "İtmiş Atlantis krallığının dərinliklərində Poseydonun üçdişli əsası ilə gizli xəzinələri aç.",
    symbols: ATLANTIS_SYMBOLS,
  },
  {
    slug: "pharaohs-riches",
    title: "Pharaoh's Riches",
    provider: "Golden Sands",
    categories: ["Populyar", "Klassik", "Jackpot"],
    rtp: "96.6%",
    volatility: "Yüksək",
    tag: "JACKPOT",
    accentFrom: "#78350f",
    accentVia: "#b45309",
    accentTo: "#1e3a8a",
    badgeColor: "from-amber-400 to-yellow-600",
    heroGlyph: "🏺",
    secondaryGlyphs: ["👁️", "🔺"],
    description: "Qədim Misir piramidalarının qızıl möhürünü qır və fironların bitməyən sərvətinə sahib ol.",
    jackpotPool: "95,400 AZN",
    symbols: PHARAOH_SYMBOLS,
  },
  {
    slug: "wild-west-wonders",
    title: "Wild West Wonders",
    provider: "Frontier Studio",
    categories: ["Populyar", "Megaways"],
    rtp: "96.8%",
    volatility: "Yüksək",
    tag: "HOT",
    accentFrom: "#7c2d12",
    accentVia: "#92400e",
    accentTo: "#451a03",
    badgeColor: "from-amber-500 to-red-600",
    heroGlyph: "🤠",
    secondaryGlyphs: ["💰", "🧨"],
    description: "Vəhşi Qərbin qızıl qatarını tut! Şerif ulduzu Wild-ları və dinamit Scatter bonusları aktivdir.",
    symbols: WILD_WEST_SYMBOLS,
  },
  {
    slug: "golden-olympus",
    title: "Golden Olympus",
    provider: "Mythos Play",
    categories: ["Populyar", "Jackpot", "Megaways"],
    rtp: "96.5%",
    volatility: "Yüksək",
    tag: "VIP",
    accentFrom: "#1e3a8a",
    accentVia: "#4338ca",
    accentTo: "#ca8a04",
    badgeColor: "from-yellow-400 to-blue-500",
    heroGlyph: "⚡",
    secondaryGlyphs: ["👑", "🏆"],
    description: "Olimp zirvəsindən Zevsin ildırımları ilə 500x-ə qədər ani çarpanlar əldə et.",
    jackpotPool: "215,000 AZN",
    symbols: DEFAULT_BOOK_SYMBOLS,
  },
  {
    slug: "cyber-spin-2077",
    title: "Cyber Spin 2077",
    provider: "CyberPlay",
    categories: ["Yeni"],
    rtp: "97.0%",
    volatility: "Orta",
    tag: "NEW",
    accentFrom: "#0f172a",
    accentVia: "#0284c7",
    accentTo: "#9333ea",
    badgeColor: "from-sky-400 to-purple-500",
    heroGlyph: "🤖",
    secondaryGlyphs: ["⚡", "💠"],
    description: "Gələcəyin neon şəhərində yüksək texnologiyalı çarxlar və fasiləsiz bonus fırlanmaları.",
    symbols: NEON_SYMBOLS,
  },
  {
    slug: "aztec-emerald",
    title: "Aztec Emerald",
    provider: "JungleReel",
    categories: ["Klassik", "Jackpot"],
    rtp: "96.3%",
    volatility: "Orta",
    accentFrom: "#064e3b",
    accentVia: "#047857",
    accentTo: "#ca8a04",
    badgeColor: "from-emerald-400 to-amber-400",
    heroGlyph: "🗿",
    secondaryGlyphs: ["💎", "☀️"],
    description: "Cəngəlliyin zümrüd məbədində qədim Astek xəzinəsini kəşf et.",
    symbols: PHARAOH_SYMBOLS,
  },
  {
    slug: "lucky-clover-777",
    title: "Lucky Clover 777",
    provider: "SolarSpin",
    categories: ["Klassik"],
    rtp: "96.2%",
    volatility: "Aşağı",
    accentFrom: "#14532d",
    accentVia: "#15803d",
    accentTo: "#eab308",
    badgeColor: "from-green-400 to-yellow-400",
    heroGlyph: "🍀",
    secondaryGlyphs: ["7️⃣", "🪙"],
    description: "Dördyarpaqlı yonca və şanslı 777 simvolları ilə sabit və zövqlü qələbələr.",
    symbols: FRUIT_SYMBOLS,
  },
  {
    slug: "royal-roulette-live",
    title: "Royal Roulette Live",
    provider: "Gameru Live",
    categories: ["Live Casino", "Populyar"],
    rtp: "97.3%",
    volatility: "Orta",
    tag: "LIVE",
    accentFrom: "#1e1b4b",
    accentVia: "#991b1b",
    accentTo: "#b45309",
    badgeColor: "from-rose-500 to-amber-400",
    heroGlyph: "🎡",
    secondaryGlyphs: ["🪙", "👑"],
    description: "VIP studiyadan canlı rulet atmosferi — sürətli raundlar və yüksək limitlər.",
    symbols: NEON_SYMBOLS,
  },
  {
    slug: "lightning-blackjack",
    title: "Lightning Blackjack",
    provider: "Gameru Live",
    categories: ["Live Casino"],
    rtp: "99.1%",
    volatility: "Aşağı",
    tag: "LIVE",
    accentFrom: "#0f172a",
    accentVia: "#1e3a8a",
    accentTo: "#0284c7",
    badgeColor: "from-sky-400 to-blue-600",
    heroGlyph: "🃏",
    secondaryGlyphs: ["⚡", "♠️"],
    description: "İldırım multiplikatorlu canlı 21 masası — peşəkar dilerlər və ani ödənişlər.",
    symbols: NEON_SYMBOLS,
  },
  {
    slug: "diamond-rush-pro",
    title: "Diamond Rush Pro",
    provider: "Nova Gaming",
    categories: ["Jackpot", "Yeni"],
    rtp: "96.7%",
    volatility: "Yüksək",
    tag: "JACKPOT",
    accentFrom: "#1e3a8a",
    accentVia: "#0369a1",
    accentTo: "#06b6d4",
    badgeColor: "from-cyan-300 to-blue-500",
    heroGlyph: "💎",
    secondaryGlyphs: ["✨", "👑"],
    description: "Parlaq brilyant kaskadları və qızıl kasa bonus raundları ilə böyük uduşlar.",
    jackpotPool: "174,300 AZN",
    symbols: DEFAULT_BOOK_SYMBOLS,
  },
  {
    slug: "viking-valhalla",
    title: "Viking Valhalla",
    provider: "Nordic Forge",
    categories: ["Megaways", "Populyar"],
    rtp: "96.6%",
    volatility: "Yüksək",
    accentFrom: "#1e293b",
    accentVia: "#334155",
    accentTo: "#0284c7",
    badgeColor: "from-sky-400 to-amber-400",
    heroGlyph: "⚔️",
    secondaryGlyphs: ["🛡️", "⚡"],
    description: "Şimal dənizlərinin qorxusuz vikinqləri ilə Valhalla qızıllarını fəth et.",
    symbols: ATLANTIS_SYMBOLS,
  },
  {
    slug: "inferno-joker",
    title: "Inferno Joker",
    provider: "SolarSpin",
    categories: ["Klassik", "Populyar"],
    rtp: "96.4%",
    volatility: "Yüksək",
    tag: "HOT",
    accentFrom: "#450a0a",
    accentVia: "#b91c1c",
    accentTo: "#f59e0b",
    badgeColor: "from-red-500 to-yellow-400",
    heroGlyph: "🃏",
    secondaryGlyphs: ["🔥", "⭐"],
    description: "Alovlu Cokerin sürpriz Re-Spin funksiyası ilə hər fırlanmada adrenalini hiss et.",
    symbols: FRUIT_SYMBOLS,
  },
  {
    slug: "starlight-gems",
    title: "Starlight Gems",
    provider: "Mythos Play",
    categories: ["Yeni", "Megaways"],
    rtp: "96.9%",
    volatility: "Orta",
    tag: "NEW",
    accentFrom: "#3b0764",
    accentVia: "#6d28d9",
    accentTo: "#0284c7",
    badgeColor: "from-fuchsia-400 to-sky-400",
    heroGlyph: "🌟",
    secondaryGlyphs: ["🔮", "💎"],
    description: "Səma işıqları altında qiymətli daşları sıraya düz və ulduz yağışı bonusunu qazan.",
    symbols: COSMIC_SYMBOLS,
  },
];

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: "welcome-pack",
    badge: "XOŞ GƏLDİN PAKETİ • EKSKLÜZİV",
    title: "BOOK OF GAMERU",
    highlight: "200% BONUS + 100 FREE SPIN",
    subtitle:
      "İlk depozitinə 2,500 AZN-ə qədər bonus qazan və GAMERU-nun ən populyar 5×3 qızıl slotunda şansını sına!",
    ctaLabel: "PLAY NOW",
    gameSlug: "book-of-gameru",
    gradient: "from-[#0f1d40] via-[#1b1448] to-[#451f0a]",
    accentGlow: "from-amber-400/25 via-sky-500/20 to-transparent",
    emblem: "📖",
    stats: [
      { label: "Maks. Uduş", value: "10,000x" },
      { label: "RTP", value: "96.8%" },
      { label: "Aktiv Jackpot", value: "148,500 AZN" },
    ],
  },
  {
    id: "neon-tournament",
    badge: "HƏFTƏLİK TURNİR • CANLI",
    title: "NEON TREASURES",
    highlight: "50,000 AZN MÜKAFAT FONDU",
    subtitle:
      "Kiberpank çarxlarında ən yüksək multiplikatoru tut, liderlər cədvəlinə yüksəl və nağd mükafatları paylaş.",
    ctaLabel: "PLAY NOW",
    gameSlug: "neon-treasures",
    gradient: "from-[#06243b] via-[#2b1055] to-[#4a0d38]",
    accentGlow: "from-cyan-400/30 via-fuchsia-500/20 to-transparent",
    emblem: "💠",
    stats: [
      { label: "Mükafat Fondu", value: "50,000 AZN" },
      { label: "RTP", value: "97.1%" },
      { label: "İştirakçı", value: "1,840+" },
    ],
  },
  {
    id: "dragons-jackpot",
    badge: "GÜNDƏLİK JACKPOT DROPS",
    title: "DRAGON'S FORTUNE",
    highlight: "312,900 AZN MEGA JACKPOT",
    subtitle:
      "Hər fırlanmada təsadüfi düşən qızıl əjdaha jackpotu! Minimum 0.50 AZN mərc ilə böyük uduşa qoşul.",
    ctaLabel: "PLAY NOW",
    gameSlug: "dragons-fortune",
    gradient: "from-[#3b0b0b] via-[#591d0c] to-[#1e1b4b]",
    accentGlow: "from-orange-500/30 via-amber-400/20 to-transparent",
    emblem: "🐉",
    stats: [
      { label: "Mega Pool", value: "312,900 AZN" },
      { label: "Min. Mərc", value: "0.50 AZN" },
      { label: "Son Qalib", value: "4,820 AZN" },
    ],
  },
];

export const INITIAL_TOP_WINNERS: TopWinner[] = [
  { id: "w1", nickname: "Elvin_777", gameTitle: "Book of Gameru", gameSlug: "book-of-gameru", amount: 2450.0, timeAgo: "indicə", avatarBg: "from-amber-400 to-orange-500" },
  { id: "w2", nickname: "Nigar_VIP", gameTitle: "Dragon's Fortune", gameSlug: "dragons-fortune", amount: 4820.5, timeAgo: "1 dəq", avatarBg: "from-sky-400 to-blue-600" },
  { id: "w3", nickname: "Tural_AZ", gameTitle: "Neon Treasures", gameSlug: "neon-treasures", amount: 1180.0, timeAgo: "2 dəq", avatarBg: "from-fuchsia-500 to-purple-600" },
  { id: "w4", nickname: "Rashad_X", gameTitle: "Pharaoh's Riches", gameSlug: "pharaohs-riches", amount: 940.25, timeAgo: "3 dəq", avatarBg: "from-emerald-400 to-teal-600" },
  { id: "w5", nickname: "Aysel_99", gameTitle: "Fruit Blaze Deluxe", gameSlug: "fruit-blaze-deluxe", amount: 615.0, timeAgo: "4 dəq", avatarBg: "from-rose-400 to-red-600" },
  { id: "w6", nickname: "Murad_Pro", gameTitle: "Wild West Wonders", gameSlug: "wild-west-wonders", amount: 3120.0, timeAgo: "5 dəq", avatarBg: "from-amber-500 to-yellow-600" },
  { id: "w7", nickname: "Orxan_K", gameTitle: "Cosmic Cubes", gameSlug: "cosmic-cubes", amount: 785.5, timeAgo: "7 dəq", avatarBg: "from-indigo-400 to-blue-600" },
  { id: "w8", nickname: "Leyla_Star", gameTitle: "Atlantis Slots", gameSlug: "atlantis-slots", amount: 1540.0, timeAgo: "9 dəq", avatarBg: "from-cyan-400 to-sky-600" },
  { id: "w9", nickname: "Kamran_Baku", gameTitle: "Golden Olympus", gameSlug: "golden-olympus", amount: 2890.0, timeAgo: "11 dəq", avatarBg: "from-yellow-400 to-amber-600" },
  { id: "w10", nickname: "Farid_88", gameTitle: "Royal Roulette Live", gameSlug: "royal-roulette-live", amount: 1320.0, timeAgo: "14 dəq", avatarBg: "from-pink-500 to-rose-600" },
];

export const SIMULATED_NICKNAMES = [
  "Samir_90",
  "Gunel_VIP",
  "Ramil_AZ",
  "Vusal_777",
  "Narmin_X",
  "Cavid_Pro",
  "Emin_Gold",
  "Sabina_K",
  "Kanan_Baku",
  "Fidan_Lucky",
];

export const GAME_CATEGORIES: ("Hamısı" | GameCategory)[] = [
  "Hamısı",
  "Populyar",
  "Yeni",
  "Megaways",
  "Jackpot",
  "Klassik",
  "Live Casino",
];

export function getGameBySlug(slug: string): GameItem | undefined {
  return GAMES.find((g) => g.slug === slug);
}
