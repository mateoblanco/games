import { gamesConfig } from "@/config/games";

export type EntrySource = 'theme' | 'fill';

export type ClueEntry = {
  word: string;
  clue: string;
  source?: EntrySource;
};

export type LengthBucketSplit = {
  b34: number;
  b56: number;
  b78: number;
  b9p: number;
};

export const MIN_GRID_WORD_LENGTH = gamesConfig.crossword.generation.wordLength.minGrid;
// const ENYE_REGEX = /(?:ñ|n\u0303)/iu;

const sanitizeCrosswordWord = (rawWord: string): string | null => {
  const trimmed = rawWord.trim();
  if (!trimmed) return null;

  // Reject words that contain Ñ/ñ explicitly, even if they could be normalized.
  // if (ENYE_REGEX.test(trimmed.normalize('NFC'))) {
  //   return null;
  // }

  const normalized = trimmed
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();

  return /^[A-ZÑñ]+$/.test(normalized) ? normalized : null;
};

export const deduplicateWords = (words: string[]): string[] => {
  const seen = new Set<string>();
  return words.filter((word) => {
    const key = word.toUpperCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const deduplicateEntries = (entries: ClueEntry[]): ClueEntry[] => {
  const seen = new Set<string>();
  return entries.filter((entry) => {
    const key = entry.word.toUpperCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const normalizeWords = (words: string[]): string[] =>
  deduplicateWords(
    words
      .map((word) => sanitizeCrosswordWord(word))
      .filter((word): word is string => Boolean(word))
  );

export const normalizeEntries = (entries: ClueEntry[]): ClueEntry[] =>
  deduplicateEntries(
    entries
      .map((entry): ClueEntry | null => {
        const word = sanitizeCrosswordWord(entry.word);
        if (!word) return null;

        return {
          word,
          clue: entry.clue.trim(),
          source: entry.source ?? 'theme',
        };
      })
      .filter((entry): entry is ClueEntry => Boolean(entry && entry.clue.length > 0))
  );

// Short proxy for cross potential: these letters are common and usually improve intersections.
const hasCommonCrossLetters = (word: string) => /[EARSNTOIL]/.test(word);

export const filterEntriesForGrid = (
  entries: ClueEntry[],
  gridSize: number,
  maxWordLength = gridSize
): ClueEntry[] =>
  deduplicateEntries(
    entries.filter(
      (entry) =>
        entry.word.length >= MIN_GRID_WORD_LENGTH &&
        entry.word.length <= Math.min(gridSize, maxWordLength)
    )
  );

export const rebalanceEntriesForPacking = (
  entries: ClueEntry[],
  gridSize: number,
  maxCandidates = 260
): ClueEntry[] => {
  // Keep a candidate mix that is placeable on the current grid, especially on 11x11.
  const eligible = filterEntriesForGrid(entries, gridSize);
  if (eligible.length === 0) return [];

  const uniqueByWord = new Map<string, ClueEntry>();
  eligible.forEach((entry) => {
    uniqueByWord.set(entry.word, entry);
  });

  const all = Array.from(uniqueByWord.values());
  const target = Math.min(maxCandidates, all.length);

  const scoreForPacking = (entry: ClueEntry) => {
    // Favor shorter words, crossable letter composition, and themed entries over fill entries.
    const len = entry.word.length;
    const crossBonus = hasCommonCrossLetters(entry.word) ? 3 : 0;
    const sourceBonus = entry.source === 'theme' ? 2 : 0;
    const lenScore =
      len <= 4 ? 10 :
        len <= 6 ? 8 :
          len <= 8 ? 5 : 2;
    return lenScore + crossBonus + sourceBonus;
  };

  const byScore = (a: ClueEntry, b: ClueEntry) => {
    const diff = scoreForPacking(b) - scoreForPacking(a);
    if (diff !== 0) return diff;
    return a.word.length - b.word.length;
  };

  const bucket34 = all.filter((e) => e.word.length <= 4).sort(byScore);
  const bucket56 = all.filter((e) => e.word.length >= 5 && e.word.length <= 6).sort(byScore);
  const bucket78 = all.filter((e) => e.word.length >= 7 && e.word.length <= 8).sort(byScore);
  const bucket9p = all.filter((e) => e.word.length >= 9).sort(byScore);

  const isMobileTight = gridSize <= 11;
  // Length bucket quotas: tighter grids need more short words to increase total placements.
  const min34 = Math.floor(target * (isMobileTight ? 0.4 : 0.35));
  const min56 = Math.floor(target * (isMobileTight ? 0.3 : 0.35));
  const min78 = Math.floor(target * (isMobileTight ? 0.1 : 0.15));
  const max9p = Math.max(1, Math.floor(target * (isMobileTight ? 0.05 : 0.1)));

  const selected: ClueEntry[] = [];
  const seen = new Set<string>();
  const takeFrom = (bucket: ClueEntry[], n: number) => {
    for (const entry of bucket) {
      if (n <= 0) break;
      if (seen.has(entry.word)) continue;
      selected.push(entry);
      seen.add(entry.word);
      n -= 1;
    }
  };

  takeFrom(bucket34, min34);
  takeFrom(bucket56, min56);
  takeFrom(bucket78, min78);
  takeFrom(bucket9p, max9p);

  const mergedByPriority = [...bucket34, ...bucket56, ...bucket78, ...bucket9p];
  for (const entry of mergedByPriority) {
    if (selected.length >= target) break;
    if (seen.has(entry.word)) continue;
    if (entry.word.length >= 9) {
      const currentLong = selected.filter((e) => e.word.length >= 9).length;
      if (currentLong >= max9p) continue;
    }
    selected.push(entry);
    seen.add(entry.word);
  }

  return selected;
};

export const getLengthBucketSplit = (entries: ClueEntry[]): LengthBucketSplit => {
  const split: LengthBucketSplit = { b34: 0, b56: 0, b78: 0, b9p: 0 };
  entries.forEach((entry) => {
    const len = entry.word.length;
    if (len <= 4) split.b34 += 1;
    else if (len <= 6) split.b56 += 1;
    else if (len <= 8) split.b78 += 1;
    else split.b9p += 1;
  });
  return split;
};

export const prepareEntriesForGrid = (
  entries: ClueEntry[],
  gridSize: number,
  maxCandidates = 300
): ClueEntry[] =>
  deduplicateEntries(filterEntriesForGrid(normalizeEntries(entries), gridSize)).slice(0, maxCandidates);
