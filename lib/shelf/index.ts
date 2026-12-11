import TABLES from './ttuhsc_2026_27.json';
import { deckCounts } from '../guides/counts';

// NBME shelf (clinical science subject exam) percentiles, for /shelf-percentiles and
// one page per shelf. Danny 2026-12-11: use Texas Tech's published tables.
//
// SOURCE: Texas Tech University Health Sciences Center, SOM OP 30.01 Appendix A,
// "Clerkship NBME Grading Tables 2026-2027" (April 30, 2026),
// https://www.ttuhsc.edu/sites/default/files/2026-08/SOMOP30.01.A.pdf, tables 7 to 12.
// Texas Tech averaged NBME's quarterly percentile norms for 2022-23, 2023-24 and
// 2024-25. Column 0 is quarter 1 (their clerkships 1 to 3), column 1 is quarter 3
// (clerkships 4 to 6). Rows are equated percent correct scores 100 down to 55, plus
// 54 meaning "54 or below". A percentile is the share of first-time takers who scored
// at or below the score. Parsed with pdftotext; checked against Texas Tech's own
// cutoff tables (Appendix H: FM 80th = 79 and 82, FM CCM 80th = 80 and 83) and their
// minimum passing scores (Appendix A tables 1 to 6). No Neurology or Emergency
// Medicine: Texas Tech does not publish them.
//
// No em or en dashes anywhere.

export type TableKey = keyof typeof TABLES;
type Table = Record<string, [number, number]>;
const T = TABLES as unknown as Record<TableKey, Table>;

/** 0 = clerkships 1 to 3 (quarter 1), 1 = clerkships 4 to 6 (quarter 3). */
export type Half = 0 | 1;
export const MIN_SCORE = 54;
export const MAX_SCORE = 100;

export const clampScore = (s: number) => Math.max(MIN_SCORE, Math.min(MAX_SCORE, Math.round(s)));

/** Percentile (share at or below) for a score; scores under 54 read as "54 or below". */
export function shelfPercentile(table: TableKey, score: number, half: Half): number {
  return T[table][String(clampScore(score))][half];
}

/** The lowest score whose percentile reaches `p`. */
export function scoreFor(table: TableKey, half: Half, p: number): number {
  let best = MAX_SCORE;
  for (const [k, v] of Object.entries(T[table])) if (v[half] >= p && +k < best) best = +k;
  return best;
}

/** Every row, high to low: [score, q1, q3]. */
export function tableRows(table: TableKey): [number, number, number][] {
  return Object.entries(T[table]).map(([k, v]) => [+k, v[0], v[1]] as [number, number, number]).sort((a, b) => b[0] - a[0]);
}

/** "76th", "under 1st" for 0. */
export function pctLabel(p: number): string {
  if (p <= 0) return 'under 1st';
  const s = p % 100 >= 11 && p % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[p % 10] || 'th';
  return `${p}${s}`;
}

/** Two schools that publish their shelf lines, both checked against their PDFs. */
export const SCHOOL_LINES = [
  { id: 'ttu', name: 'Texas Tech', year: '2026-27', honors: 80, highPass: 70, pass: 10, url: 'https://www.ttuhsc.edu/sites/default/files/2026-08/SOMOP30.01.H.pdf' },
  { id: 'uthsc', name: 'UTHSC', year: '2025-26', honors: 75, highPass: 55, pass: 5, url: 'https://uthsc.edu/medicine/medical-education/documents/2025-2026-m3-grading-cutoffs.pdf' },
] as const;

export const SOURCE = {
  short: 'NBME national data 2022-23 to 2024-25, via Texas Tech',
  long: "Texas Tech SOM OP 30.01 Appendix A (April 30, 2026): the average of NBME's quarterly percentile norms for 2022-23, 2023-24 and 2024-25",
  url: 'https://www.ttuhsc.edu/sites/default/files/2026-08/SOMOP30.01.A.pdf',
};

export type ShelfPage = {
  slug: string;
  name: string;
  /** The shelf as students say it in a sentence ("the Surgery shelf"). */
  short: string;
  tables: { key: TableKey; label: string }[];
  guide: string;
  /** Rounded "N+" question count for this rotation in the app (lib/guides counts). */
  questions: string;
  title: string;
  description: string;
};

const page = (slug: string, name: string, short: string, tables: ShelfPage['tables'], rotation: string, guide: string): ShelfPage => ({
  slug, name, short, tables, guide,
  questions: deckCounts(rotation).display.total,
  title: `${name} Shelf Percentiles: NBME Score to Percentile`,
  description: `Your NBME ${name} shelf score as a percentile, early or late in the clerkship year, plus the score for honors at two schools. NBME national data.`,
});

export const SHELVES: ShelfPage[] = [
  page('surgery', 'Surgery', 'Surgery', [{ key: 'surgery', label: 'Surgery' }], 'surgery', '/guides/surgery'),
  page('internal-medicine', 'Internal Medicine', 'Medicine', [{ key: 'im', label: 'Medicine' }], 'internal_medicine', '/guides/internal-medicine'),
  page('obgyn', 'OB/GYN', 'OB/GYN', [{ key: 'obgyn', label: 'OB/GYN' }], 'obgyn', '/guides/obgyn'),
  page('pediatrics', 'Pediatrics', 'Pediatrics', [{ key: 'peds', label: 'Pediatrics' }], 'pediatrics', '/guides/pediatrics'),
  page('psychiatry', 'Psychiatry', 'Psychiatry', [{ key: 'psych', label: 'Psychiatry' }], 'psychiatry', '/guides/psychiatry'),
  page('family-medicine', 'Family Medicine', 'Family Medicine', [{ key: 'fm', label: 'Core' }, { key: 'fmccm', label: 'Core + Chronic + MSK' }], 'family_medicine', '/guides/family-medicine'),
];

export const shelfBySlug = (slug: string) => SHELVES.find((s) => s.slug === slug);
