import { gamesConfig } from "@/config/games";

/**
 * Template-based mini crossword filler.
 *
 * Instead of greedy placement, this module defines fixed 5x5 grid patterns
 * (black cell layouts) and uses CSP backtracking to find a valid word assignment
 * for all slots. This reliably produces 6-10 word grids, versus the ~5 words
 * the greedy approach gets stuck at.
 *
 * Templates are tried in order; the first successful fill is returned.
 */

type SlotWithCells = {
  id: number;
  row: number;
  col: number;
  direction: 'across' | 'down';
  length: number;
  cells: Array<{ row: number; col: number }>;
};

type Intersection = {
  slotA: number;
  posA: number;
  slotB: number;
  posB: number;
};

export type MiniTemplateResult = {
  grid: string[];
  puzzle: {
    chars: string[];
    config: { width: number; height: number };
    words: Set<string>;
  };
  puzzleDensity: number;
};

// Each template is defined by its black cell positions in a 5x5 grid.
// Words slots are derived automatically: any run of ≥3 consecutive white cells
// in a row or column becomes a slot.
//
// Template word profiles:
//   2-corners : 4×4-letter + 6×5-letter = 10 words  (matches pool with 40-50% 4-letter)
//   4-corners : 4×3-letter + 6×5-letter = 10 words  (matches pool with 10-20% 3-letter)
const TEMPLATES: Array<{ name: string; blackCells: Array<[number, number]> }> = [
  { name: '2-corners', blackCells: [[0, 0], [4, 4]] },
  { name: '4-corners', blackCells: [[0, 0], [0, 4], [4, 0], [4, 4]] },
];

function buildSlots(size: number, blackSet: Set<string>): SlotWithCells[] {
  const slots: SlotWithCells[] = [];
  let id = 0;

  for (let row = 0; row < size; row++) {
    let col = 0;
    while (col < size) {
      if (blackSet.has(`${row},${col}`)) { col++; continue; }
      const start = col;
      while (col < size && !blackSet.has(`${row},${col}`)) col++;
      const len = col - start;
      if (len >= 3) {
        slots.push({
          id: id++, row, col: start, direction: 'across', length: len,
          cells: Array.from({ length: len }, (_, i) => ({ row, col: start + i })),
        });
      }
    }
  }

  for (let col = 0; col < size; col++) {
    let row = 0;
    while (row < size) {
      if (blackSet.has(`${row},${col}`)) { row++; continue; }
      const start = row;
      while (row < size && !blackSet.has(`${row},${col}`)) row++;
      const len = row - start;
      if (len >= 3) {
        slots.push({
          id: id++, row: start, col, direction: 'down', length: len,
          cells: Array.from({ length: len }, (_, i) => ({ row: start + i, col })),
        });
      }
    }
  }

  return slots;
}

function buildIntersections(slots: SlotWithCells[]): Intersection[] {
  const result: Intersection[] = [];
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      if (slots[i].direction === slots[j].direction) continue;
      for (let pi = 0; pi < slots[i].cells.length; pi++) {
        for (let pj = 0; pj < slots[j].cells.length; pj++) {
          if (
            slots[i].cells[pi].row === slots[j].cells[pj].row &&
            slots[i].cells[pi].col === slots[j].cells[pj].col
          ) {
            result.push({ slotA: slots[i].id, posA: pi, slotB: slots[j].id, posB: pj });
          }
        }
      }
    }
  }
  return result;
}

function isWordCompatible(
  word: string,
  slotId: number,
  assignment: Map<number, string>,
  intersections: Intersection[],
): boolean {
  for (const inter of intersections) {
    let myPos: number, otherSlotId: number, otherPos: number;
    if (inter.slotA === slotId) {
      myPos = inter.posA; otherSlotId = inter.slotB; otherPos = inter.posB;
    } else if (inter.slotB === slotId) {
      myPos = inter.posB; otherSlotId = inter.slotA; otherPos = inter.posA;
    } else continue;
    const other = assignment.get(otherSlotId);
    if (other && other[otherPos] !== word[myPos]) return false;
  }
  return true;
}

let backtrackAttempts = 0;
const MAX_BACKTRACK_ATTEMPTS = 50000;

function solve(
  idx: number,
  slots: SlotWithCells[],
  assignment: Map<number, string>,
  usedWords: Set<string>,
  wordsByLength: Map<number, string[]>,
  intersections: Intersection[],
): boolean {
  if (backtrackAttempts++ > MAX_BACKTRACK_ATTEMPTS) return false;
  if (idx >= slots.length) return true;

  const slot = slots[idx];
  const candidates = wordsByLength.get(slot.length) ?? [];

  for (const word of candidates) {
    if (usedWords.has(word)) continue;
    if (!isWordCompatible(word, slot.id, assignment, intersections)) continue;

    assignment.set(slot.id, word);
    usedWords.add(word);

    if (solve(idx + 1, slots, assignment, usedWords, wordsByLength, intersections)) {
      return true;
    }

    assignment.delete(slot.id);
    usedWords.delete(word);
  }

  return false;
}

export function tryFillMiniTemplate(words: string[]): MiniTemplateResult | null {
  const wordsByLength = new Map<number, string[]>();
  for (const word of words) {
    const len = word.length;
    if (!wordsByLength.has(len)) wordsByLength.set(len, []);
    wordsByLength.get(len)!.push(word);
  }

  const SIZE = gamesConfig.miniCrossword.generation.gridSize;

  for (const tpl of TEMPLATES) {
    const blackSet = new Set(tpl.blackCells.map(([r, c]) => `${r},${c}`));
    const slots = buildSlots(SIZE, blackSet);
    const intersections = buildIntersections(slots);
    const assignment = new Map<number, string>();
    const usedWords = new Set<string>();
    backtrackAttempts = 0;

    if (!solve(0, slots, assignment, usedWords, wordsByLength, intersections)) continue;

    // Build chars array and word set from assignment
    const chars: string[] = Array(SIZE * SIZE).fill(' ');
    const placedWords = new Set<string>();
    for (const [slotId, word] of assignment) {
      const slot = slots.find((s) => s.id === slotId)!;
      placedWords.add(word);
      for (let i = 0; i < slot.cells.length; i++) {
        chars[slot.cells[i].row * SIZE + slot.cells[i].col] = word[i];
      }
    }

    // Build grid rows (' ' → '#' for display)
    const grid: string[] = [];
    for (let r = 0; r < SIZE; r++) {
      let row = '';
      for (let c = 0; c < SIZE; c++) {
        const ch = chars[r * SIZE + c];
        row += ch === ' ' ? '#' : ch;
      }
      grid.push(row);
    }

    // Density: total letter-slots / total cells (can exceed 1 due to shared intersection cells)
    let totalLetters = 0;
    for (const word of placedWords) totalLetters += word.length;

    console.info({
      event: 'mini_template_fill_success',
      template: tpl.name,
      wordCount: placedWords.size,
      backtrackAttempts,
    });

    return {
      grid,
      puzzle: { chars, config: { width: SIZE, height: SIZE }, words: placedWords },
      puzzleDensity: totalLetters / (SIZE * SIZE),
    };
  }

  console.info({
    event: 'mini_template_fill_failed',
    templatesAttempted: TEMPLATES.length,
    wordPoolSize: words.length,
  });

  return null;
}
