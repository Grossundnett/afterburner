/** Race source definitions for the daily scraper. */

export interface RaceSource {
  name: string;
  tier: "a" | "b" | "c";
  urls: string[];
  /** Only Tier A runs daily; B runs weekly (Mon); C runs weekly (Mon). */
  schedule: "daily" | "weekly";
}

/** Tier A: aggregators — broad coverage, daily */
const tierA: RaceSource[] = [
  {
    name: "racesindia",
    tier: "a",
    schedule: "daily",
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
  },
  {
    name: "zenmountain",
    tier: "a",
    schedule: "daily",
    urls: ["https://zenmountain.in"],
  },
  {
    name: "indiarunning",
    tier: "a",
    schedule: "daily",
    urls: ["https://indiarunning.com"],
  },
  {
    name: "eventzalley",
    tier: "a",
    schedule: "daily",
    urls: ["https://eventzalley.com"],
  },
];

/** Tier B: organisers and series — catch dates early, weekly */
const tierB: RaceSource[] = [
  {
    name: "bergmantri",
    tier: "b",
    schedule: "weekly",
    urls: ["https://bergmantri.com"],
  },
  {
    name: "nebsports",
    tier: "b",
    schedule: "weekly",
    urls: ["https://nebsports.in"],
  },
  {
    name: "audaxindia",
    tier: "b",
    schedule: "weekly",
    urls: ["https://audaxindia.in"],
  },
  {
    name: "openwaterswimsindia",
    tier: "b",
    schedule: "weekly",
    urls: ["https://openwaterswimsindia.com"],
  },
];

export const ALL_SOURCES = [...tierA, ...tierB];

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
