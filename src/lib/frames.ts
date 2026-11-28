export type DecorKind =
  | "lights"
  | "bunting"
  | "balloons"
  | "hearts"
  | "flowers"
  | "stars"
  | "film"
  | "snow"
  | "neon"
  | "minimal"
  | "confetti"
  | "sparkles"
  | "clouds"
  | "trees"
  | "halftone"
  | "starburst"
  | "speech"
  | "space";

export interface FrameTheme {
  id: string;
  name: string;
  title: string;
  subtitle: string;
  /** [warna atas, warna bawah] untuk gradasi latar frame */
  bg: [string, string];
  accent: string;
  accent2: string;
  textColor: string;
  slotBorder: string;
  decor: DecorKind[];
  /** Nama family font Google yang dipakai untuk judul di canvas */
  titleFont: string;
}

export const FRAMES: FrameTheme[] = [
  {
    id: "pasar-malam",
    name: "Pasar Malam",
    title: "JEPRETIN",
    subtitle: "Pasar Malam • Seru Bareng",
    bg: ["#1e1b4b", "#581c87"],
    accent: "#facc15",
    accent2: "#ec4899",
    textColor: "#fef9c3",
    slotBorder: "#facc15",
    decor: ["lights", "bunting", "stars", "confetti"],
    titleFont: '"Baloo 2"',
  },
  {
    id: "balon-pastel",
    name: "Balon Pastel",
    title: "Happy Day!",
    subtitle: "Balon Pastel • Ulang Tahun",
    bg: ["#fdf2f8", "#dbeafe"],
    accent: "#f472b6",
    accent2: "#60a5fa",
    textColor: "#9d174d",
    slotBorder: "#ffffff",
    decor: ["balloons", "stars", "confetti", "clouds"],
    titleFont: '"Fredoka"',
  },
  {
    id: "romans-mawar",
    name: "Romans Mawar",
    title: "Love Story",
    subtitle: "Romans Mawar • Untuk Kita Berdua",
    bg: ["#fff1f2", "#ffe4e6"],
    accent: "#e11d48",
    accent2: "#fb7185",
    textColor: "#881337",
    slotBorder: "#fecdd3",
    decor: ["hearts", "flowers", "sparkles"],
    titleFont: '"Dancing Script"',
  },
  {
    id: "wedding-emas",
    name: "Wedding Emas",
    title: "The Wedding",
    subtitle: "Wedding Emas • Hari Bahagia",
    bg: ["#fffbeb", "#fef3c7"],
    accent: "#b45309",
    accent2: "#d4af37",
    textColor: "#78350f",
    slotBorder: "#d4af37",
    decor: ["flowers", "minimal", "sparkles"],
    titleFont: '"Playfair Display"',
  },
  {
    id: "neon-night",
    name: "Neon Night",
    title: "NEON NIGHT",
    subtitle: "Neon Night • Pesta Malam",
    bg: ["#030712", "#111827"],
    accent: "#22d3ee",
    accent2: "#e879f9",
    textColor: "#ecfeff",
    slotBorder: "#22d3ee",
    decor: ["neon", "stars"],
    titleFont: '"Bebas Neue"',
  },
  {
    id: "retro-film",
    name: "Retro Film",
    title: "RETRO FILM",
    subtitle: "Retro Film • Klasik 35mm",
    bg: ["#292524", "#1c1917"],
    accent: "#f59e0b",
    accent2: "#a8a29e",
    textColor: "#fef3c7",
    slotBorder: "#44403c",
    decor: ["film"],
    titleFont: '"Bebas Neue"',
  },
  {
    id: "natal",
    name: "Natal",
    title: "Merry Christmas",
    subtitle: "Natal • Sukacita & Damai",
    bg: ["#7f1d1d", "#14532d"],
    accent: "#facc15",
    accent2: "#f8fafc",
    textColor: "#fefce8",
    slotBorder: "#facc15",
    decor: ["snow", "lights", "stars", "trees"],
    titleFont: '"Baloo 2"',
  },
  {
    id: "komik-pop",
    name: "Komik Pop",
    title: "KOMIK POP!",
    subtitle: "Komik Pop • Pop Art Seru",
    bg: ["#fde047", "#f97316"],
    accent: "#ef4444",
    accent2: "#2563eb",
    textColor: "#111827",
    slotBorder: "#111827",
    decor: ["halftone", "starburst", "speech", "confetti"],
    titleFont: '"Baloo 2"',
  },
  {
    id: "antariksa",
    name: "Antariksa",
    title: "ANTARIKSA",
    subtitle: "Antariksa • Petualangan Galaksi",
    bg: ["#2e1065", "#020617"],
    accent: "#22d3ee",
    accent2: "#a3e635",
    textColor: "#ecfeff",
    slotBorder: "#22d3ee",
    decor: ["space", "stars", "sparkles"],
    titleFont: '"Bebas Neue"',
  },
  {
    id: "minimal-putih",
    name: "Minimal Putih",
    title: "jepretin.",
    subtitle: "Minimal Putih • Bersih & Tenang",
    bg: ["#ffffff", "#f8fafc"],
    accent: "#0f172a",
    accent2: "#94a3b8",
    textColor: "#0f172a",
    slotBorder: "#e2e8f0",
    decor: ["minimal"],
    titleFont: '"Fredoka"',
  },
];

export interface FilterDef {
  id: string;
  name: string;
  css: string;
}

export const FILTERS: FilterDef[] = [
  { id: "normal", name: "Normal", css: "none" },
  { id: "bw", name: "Hitam Putih", css: "grayscale(1)" },
  { id: "sepia", name: "Sepia", css: "sepia(0.7)" },
  { id: "vintage", name: "Vintage", css: "sepia(0.4) contrast(0.9) brightness(1.05) saturate(0.8)" },
  { id: "vivid", name: "Vivid", css: "saturate(1.6) contrast(1.1)" },
  { id: "hangat", name: "Hangat", css: "sepia(0.3) saturate(1.2) brightness(1.05)" },
  { id: "dingin", name: "Dingin", css: "hue-rotate(15deg) saturate(0.9) brightness(1.05) contrast(1.02)" },
  { id: "lembut", name: "Lembut", css: "brightness(1.12) contrast(0.88) saturate(1.05)" },
];

export interface LayoutDef {
  id: string;
  name: string;
  poses: number;
  cols: number;
  rows: number;
  desc: string;
}

export const LAYOUTS: LayoutDef[] = [
  { id: "strip3", name: "Strip 3 Pose", poses: 3, cols: 1, rows: 3, desc: "Favorit • 1 x 3 vertikal" },
  { id: "strip4", name: "Strip 4 Pose", poses: 4, cols: 1, rows: 4, desc: "Klasik • 1 x 4 vertikal" },
  { id: "grid4", name: "Grid 4 Pose", poses: 4, cols: 2, rows: 2, desc: "Kotak • 2 x 2" },
  { id: "sekali", name: "Sekali Jepret", poses: 1, cols: 1, rows: 1, desc: "1 foto besar" },
];

export interface ModeDef {
  id: string;
  name: string;
  desc: string;
  aspectW: number;
  aspectH: number;
}

export const MODES: ModeDef[] = [
  { id: "berdua", name: "Berdua", desc: "Crop rapat 4:3, pas untuk 1-2 orang", aspectW: 4, aspectH: 3 },
  { id: "rame", name: "Rame-rame", desc: "Wide 16:9, pas untuk 4-6 orang", aspectW: 16, aspectH: 9 },
];
