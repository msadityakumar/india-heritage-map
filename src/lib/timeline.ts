import type { Monument } from "../data/monuments";
import { cloudinaryResize } from "./cloudinary";

// ── Years ────────────────────────────────────────────────────────────────────
// The `era` field is free text ("7th–16th century CE", "c. 2400–1900 BCE", …),
// which is great for reading but bad for sorting. These are approximate
// numeric start/end years (negative = BCE) for each place. Later this belongs
// in the database as yearStart / yearEnd columns; until then it lives here so
// the views work without a migration. Places missing from this table fall
// back to parsing the era text.
const YEARS: Record<string, [number, number]> = {
  "rani-ki-vav": [1050, 1063],
  "modhera-sun-temple": [1026, 1027],
  "hoysaleswara-temple": [1121, 1160],
  "bhangarh-fort": [1573, 1600],
  unakoti: [650, 900],
  "sanchi-stupa": [-250, 100],
  "chittorgarh-fort": [650, 1568],
  khajuraho: [885, 1050],
  "shore-temple": [700, 728],
  "konark-sun-temple": [1250, 1255],
  "chand-baori": [800, 850],
  "kumbhalgarh-fort": [1443, 1458],
  "jaisalmer-fort": [1156, 1160],
  orchha: [1531, 1690],
  mandu: [1405, 1500],
  "gwalior-fort": [750, 1550],
  "kalinjar-fort": [650, 1550],
  "fatehpur-sikri": [1571, 1585],
  sarnath: [-250, 1100],
  "badami-caves": [550, 650],
  aihole: [450, 750],
  pattadakal: [650, 750],
  "vittala-temple": [1422, 1550],
  "virupaksha-temple": [650, 1520],
  "bidar-fort": [1429, 1500],
  "chitradurga-fort": [1650, 1780],
  shravanabelagola: [981, 983],
  "belur-temple": [1117, 1220],
  "golconda-fort": [1250, 1687],
  "warangal-fort": [1199, 1300],
  "ramappa-temple": [1213, 1250],
  "qutb-shahi-tombs": [1543, 1687],
  "lepakshi-temple": [1530, 1540],
  "ajanta-caves": [-200, 480],
  "ellora-caves": [600, 1000],
  "daulatabad-fort": [1187, 1350],
  "lonar-crater": [650, 1150],
  "kanheri-caves": [-50, 950],
  nalanda: [427, 1197],
  vikramashila: [783, 1200],
  "rohtasgarh-fort": [650, 1550],
  "mahabodhi-temple": [-250, 550],
  lothal: [-2400, -1900],
  dholavira: [-3000, -1500],
  "champaner-pavagadh": [750, 1535],
  "rang-ghar": [1746, 1750],
  majuli: [1450, 1700],
  "madan-kamdev": [850, 950],
  "tawang-monastery": [1680, 1681],
  "alchi-monastery": [1000, 1100],
  "leh-palace": [1600, 1630],
  "hemis-monastery": [1630, 1672],
  "brihadeeswarar-temple": [1003, 1010],
  "gangaikonda-cholapuram": [1025, 1035],
  "airavatesvara-temple": [1146, 1173],
  "tranquebar-fort": [1620, 1620],
  "padmanabhapuram-palace": [1550, 1601],
  "mattancherry-palace": [1545, 1555],
  "bekal-fort": [1650, 1650],
  "humayuns-tomb": [1565, 1572],
};

// Fallback: read years out of the era text, for places not in the table.
// "12th century CE" → [1100, 1199], "c. 2400–1900 BCE" → [-2400, -1900],
// "2nd century BCE – 6th century CE" → [-200, 599].
function parseEra(era: string): [number, number] {
  const years: number[] = [];
  for (const m of era.matchAll(/(\d[\d,]*)(st|nd|rd|th)?/g)) {
    const n = parseInt(m[1].replace(/,/g, ""));
    const suffix = era.slice((m.index ?? 0) + m[0].length).match(/\b(BCE|CE)\b/i);
    const bce = suffix?.[1].toUpperCase() === "BCE";
    if (m[2]) years.push(bce ? -n * 100 : (n - 1) * 100); // a century
    else years.push(bce ? -n : n); // a plain year
  }
  if (years.length === 0) return [9999, 9999];
  return [years[0], years[years.length - 1]];
}

export interface Dated extends Monument {
  start: number;
  end: number;
  region: Region;
}

export function withYears(m: Monument): Dated {
  const [start, end] = YEARS[m.id] ?? parseEra(m.era);
  return { ...m, start, end: Math.max(start, end), region: regionOf(m.state) };
}

export function formatYear(y: number): string {
  if (y === 9999) return "Date unknown";
  return y < 0 ? `${-y} BCE` : `${y} CE`;
}

// ── Eras (chapters) ──────────────────────────────────────────────────────────
export interface EraBand {
  key: string;
  name: string;
  range: string;
  from: number; // inclusive
  to: number; // exclusive
}

export const ERA_BANDS: EraBand[] = [
  { key: "prehistory", name: "Indus & prehistory", range: "before 600 BCE", from: -Infinity, to: -600 },
  { key: "ancient", name: "Ancient", range: "600 BCE – 600 CE", from: -600, to: 600 },
  { key: "early-medieval", name: "Early medieval", range: "600 – 1200 CE", from: 600, to: 1200 },
  { key: "late-medieval", name: "Late medieval", range: "1200 – 1550 CE", from: 1200, to: 1550 },
  { key: "early-modern", name: "Early modern", range: "1550 CE onward", from: 1550, to: Infinity },
];

// ── Regions (swimlanes) ──────────────────────────────────────────────────────
export const REGIONS = ["Himalaya", "North", "Central", "West", "East", "Northeast", "South"] as const;
export type Region = (typeof REGIONS)[number];

const STATE_REGION: Record<string, Region> = {
  Ladakh: "Himalaya",
  "Jammu and Kashmir": "Himalaya",
  "Himachal Pradesh": "Himalaya",
  Uttarakhand: "Himalaya",
  Sikkim: "Himalaya",
  Delhi: "North",
  "Uttar Pradesh": "North",
  Punjab: "North",
  Haryana: "North",
  "Madhya Pradesh": "Central",
  Chhattisgarh: "Central",
  Gujarat: "West",
  Rajasthan: "West",
  Maharashtra: "West",
  Goa: "West",
  Bihar: "East",
  Odisha: "East",
  "West Bengal": "East",
  Jharkhand: "East",
  Assam: "Northeast",
  Tripura: "Northeast",
  "Arunachal Pradesh": "Northeast",
  Meghalaya: "Northeast",
  Manipur: "Northeast",
  Mizoram: "Northeast",
  Nagaland: "Northeast",
  Karnataka: "South",
  "Tamil Nadu": "South",
  Kerala: "South",
  Telangana: "South",
  "Andhra Pradesh": "South",
  Puducherry: "South",
};

export function regionOf(state: string): Region {
  return STATE_REGION[state] ?? "Central";
}

// ── Images ───────────────────────────────────────────────────────────────────
// Cloudinary URLs get resized on the fly; local /monument-images files are
// already small enough to use as-is.
export function thumb(m: Monument, w: number, h: number): string | null {
  if (!m.imageUrl) return null;
  return cloudinaryResize(m.imageUrl, `w_${w},h_${h},c_fill,q_auto,f_auto`);
}
