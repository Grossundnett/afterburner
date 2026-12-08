/** Race source definitions for the weekly scraper. */

export interface RaceSource {
  name: string;
  tier: "a" | "b";
  urls: string[];
  /** weekly = every Monday; biweekly = even ISO weeks only */
  schedule: "weekly" | "biweekly";
  credits: number;
}

/** Tier A: aggregators — broad coverage, weekly */
const tierA: RaceSource[] = [
  {
    name: "racesindia",
    tier: "a",
    schedule: "weekly",
    urls: [
      "https://racesindia.com/sport/triathlon",
      "https://racesindia.com/sport/duathlon",
      "https://racesindia.com/sport/aquathlon",
      "https://racesindia.com/sport/open-water-swimming",
      "https://racesindia.com/sport/cycling",
      "https://racesindia.com/sport/gravel-cycling",
      "https://racesindia.com/sport/mountain-biking",
      "https://racesindia.com/sport/run",
      "https://racesindia.com/sport/trail-running",
      "https://racesindia.com/sport/hybrid",
      "https://racesindia.com/sport/obstacle-racing",
      "https://racesindia.com/sport/adventure-racing",
      "https://racesindia.com/sport/other",
    ],
    credits: 65, // 13 pages × 5 credits
  },
  {
    name: "zenmountain",
    tier: "a",
    schedule: "weekly",
    urls: ["https://zenmountain.in"],
    credits: 5,
  },
  {
    name: "indiarunning",
    tier: "a",
    schedule: "weekly",
    urls: ["https://indiarunning.com"],
    credits: 5,
  },
  {
    name: "eventzalley",
    tier: "a",
    schedule: "weekly",
    urls: ["https://eventzalley.com"],
    credits: 5,
  },
];

/** Tier B: organisers and series — biweekly */
const tierB: RaceSource[] = [
  {
    name: "bergmantri",
    tier: "b",
    schedule: "biweekly",
    urls: ["https://bergmantri.com"],
    credits: 5,
  },
  {
    name: "nebsports",
    tier: "b",
    schedule: "biweekly",
    urls: ["https://nebsports.in"],
    credits: 5,
  },
  {
    name: "audaxindia",
    tier: "b",
    schedule: "biweekly",
    urls: ["https://audaxindia.in"],
    credits: 5,
  },
  {
    name: "openwaterswimsindia",
    tier: "b",
    schedule: "biweekly",
    urls: ["https://openwaterswimsindia.com"],
    credits: 5,
  },
];

export const ALL_SOURCES = [...tierA, ...tierB];

/** ISO week number (1-53). Even weeks run biweekly sources. */
export function isoWeekNumber(d: Date): number {
  const jan4 = new Date(d.getFullYear(), 0, 4);
  const dayOfYear = Math.floor(
    (d.getTime() - jan4.getTime()) / (1000 * 60 * 60 * 24),
  );
  return Math.ceil((dayOfYear + jan4.getDay() + 1) / 7);
}

/** Tier C discovery search queries — 2 credits per query */
export const DISCOVERY_QUERIES = [
  "triathlon Karnataka 2027",
  "triathlon Bengaluru 2027",
  "duathlon India 2027",
  "aquathlon India 2027",
  "cycling event Bengaluru 2027",
  "open water swimming India 2027",
  "IRONMAN India 2027",
  "BRM brevet Bangalore 2027",
  "running event Bengaluru 2027",
  "trail running Karnataka 2027",
];

export const DISCOVERY_CREDITS = DISCOVERY_QUERIES.length * 2; // 20

export const MONTHLY_CREDIT_LIMIT = 900;

/** Map a source's sport page URL slug to our race_sport enum. */
export function inferSport(url: string, extractedSport?: string): string {
  const slug = url.match(/\/sport\/([^/?#]+)/)?.[1];
  if (slug) return slug;
  if (extractedSport) return normaliseSport(extractedSport);
  return "other";
}

function normaliseSport(raw: string): string {
  const lower = raw.toLowerCase().trim();
  const map: Record<string, string> = {
    tri: "triathlon",
    triathlon: "triathlon",
    duathlon: "duathlon",
    aquathlon: "aquathlon",
    "open water": "open-water-swimming",
    "open water swimming": "open-water-swimming",
    ows: "open-water-swimming",
    swimming: "open-water-swimming",
    cycling: "cycling",
    cycle: "cycling",
    bike: "cycling",
    gravel: "gravel-cycling",
    "gravel cycling": "gravel-cycling",
    mtb: "mountain-biking",
    "mountain biking": "mountain-biking",
    "mountain-biking": "mountain-biking",
    run: "run",
    running: "run",
    marathon: "run",
    "half marathon": "run",
    "10k": "run",
    "5k": "run",
    "trail running": "trail-running",
    trail: "trail-running",
    ultra: "trail-running",
    hybrid: "hybrid",
    ocr: "obstacle-racing",
    "obstacle course": "obstacle-racing",
    "obstacle racing": "obstacle-racing",
    adventure: "adventure-racing",
    "adventure racing": "adventure-racing",
    brm: "cycling",
    brevet: "cycling",
    cyclothon: "cycling",
    ironman: "triathlon",
    "70.3": "triathlon",
  };
  return map[lower] ?? "other";
}

/** Classify priority based on sport. */
export function classifyPriority(
  sport: string,
  name: string,
): "p1" | "p2" | "p3" {
  const lowerName = name.toLowerCase();
  if (lowerName.includes("ironman") || lowerName.includes("70.3")) return "p1";

  const p1Sports = new Set([
    "triathlon",
    "duathlon",
    "aquathlon",
    "open-water-swimming",
    "cycling",
    "gravel-cycling",
    "mountain-biking",
  ]);
  if (p1Sports.has(sport)) return "p1";

  const p2Sports = new Set(["run", "trail-running"]);
  if (p2Sports.has(sport)) return "p2";

  return "p3";
}

export function inferSportFromQuery(query: string): string {
  const lower = query.toLowerCase();
  if (lower.includes("triathlon") || lower.includes("ironman")) return "triathlon";
  if (lower.includes("duathlon")) return "duathlon";
  if (lower.includes("aquathlon")) return "aquathlon";
  if (lower.includes("open water") || lower.includes("swimming")) return "open-water-swimming";
  if (lower.includes("cycling") || lower.includes("brm") || lower.includes("brevet")) return "cycling";
  if (lower.includes("trail")) return "trail-running";
  if (lower.includes("running") || lower.includes("run")) return "run";
  return "other";
}
