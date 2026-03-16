import { WordsType } from "@/server/logic/crossword/types";

type PuzzleConfig = {
    width: number;
    height: number;
    wrapping?: boolean;
};

type PuzzleState = {
    chars: string[];
    config: PuzzleConfig;
    words: Set<string>;
};

type CharPoint = { char: string; x: number; y: number; vertical: boolean };

type AnnotatedWord = {
    index: number;
    vertical: boolean;
    word: string;
    start: { x: number; y: number };
    clue?: string;
};

export type CrosswordObjective = "word-count" | "mini-coverage";

const createEmptyPuzzle = (config: PuzzleConfig): PuzzleState => ({
    chars: Array(config.width * config.height).fill(' '),
    config,
    words: new Set<string>(),
});

const toIndex = (puzzle: PuzzleState, x: number, y: number) =>
    y * puzzle.config.width + (x % puzzle.config.width);

const getChar = (puzzle: PuzzleState, x: number, y: number) => {
    const { width, height, wrapping } = puzzle.config;
    if (y < 0 || y >= height || ((x < 0 || x >= width) && !wrapping)) {
        return ' ';
    }
    return puzzle.chars[(x + width) % width + y * width];
};

const isEmpty = (puzzle: PuzzleState, x: number, y: number) =>
    getChar(puzzle, x, y) === ' ';

const hasChar = (puzzle: PuzzleState, x: number, y: number) =>
    getChar(puzzle, x, y) !== ' ';

const copyWithWord = (
    puzzle: PuzzleState,
    x: number,
    y: number,
    vertical: boolean,
    word: string,
): PuzzleState => {
    const chars = puzzle.chars.slice();
    for (let i = 0; i < word.length; i += 1) {
        const locX = vertical ? x : x + i;
        const locY = vertical ? y + i : y;
        chars[toIndex(puzzle, locX, locY)] = word[i];
    }
    const words = new Set(puzzle.words);
    words.add(word);
    return { ...puzzle, chars, words };
};

const fits = (
    puzzle: PuzzleState,
    word: string,
    vertical: boolean,
    x: number,
    y: number,
) => {
    let connect = false;
    for (let i = 0; i < word.length; i += 1) {
        const locX = vertical ? x : x + i;
        const locY = vertical ? y + i : y;
        const existing = getChar(puzzle, locX, locY);
        const same = existing === word[i];
        const empty = existing === ' ';
        if (same) connect = true;
        // Reject side-adjacent collisions for new letters to keep valid crossword structure.
        const adjacencyClear = vertical
            ? !hasChar(puzzle, locX - 1, locY) && !hasChar(puzzle, locX + 1, locY)
            : !hasChar(puzzle, locX, locY - 1) && !hasChar(puzzle, locX, locY + 1);
        if (!(same || empty) || (!same && !empty) || (!same && empty && !adjacencyClear)) {
            return false;
        }
    }

    const startClear = vertical
        ? !hasChar(puzzle, x, y - 1)
        : !hasChar(puzzle, x - 1, y);
    const endClear = vertical
        ? !hasChar(puzzle, x, y + word.length)
        : !hasChar(puzzle, x + word.length, y);

    return connect && startClear && endClear;
};

const computePositions = (puzzle: PuzzleState): Map<string, CharPoint[]> => {
    const points: CharPoint[] = [];
    for (let index = 0; index < puzzle.chars.length; index += 1) {
        const char = puzzle.chars[index];
        if (char === ' ') continue;
        const x = index % puzzle.config.width;
        const y = Math.floor(index / puzzle.config.width);
        // A cell is a candidate crossing point for a new horizontal word if it is isolated
        // horizontally (i.e. part of a vertical existing word). Full adjacency validation
        // is deferred to `fits`, which correctly handles all crossword structural rules.
        const canCrossHorizontally = isEmpty(puzzle, x + 1, y) && isEmpty(puzzle, x - 1, y);
        // A cell is a candidate crossing point for a new vertical word if it is isolated
        // vertically (i.e. part of a horizontal existing word).
        const canCrossVertically = isEmpty(puzzle, x, y + 1) && isEmpty(puzzle, x, y - 1);

        if (canCrossHorizontally) points.push({ char, x, y, vertical: false });
        if (canCrossVertically) points.push({ char, x, y, vertical: true });
    }
    return points.reduce<Map<string, CharPoint[]>>((map, point) => {
        const list = map.get(point.char) ?? [];
        list.push(point);
        map.set(point.char, list);
        return map;
    }, new Map());
};

const addWordToPuzzle = (puzzle: PuzzleState, word: string): PuzzleState[] => {
    const options: PuzzleState[] = [];
    const positions = computePositions(puzzle);
    const letters = word.split('');
    letters.forEach((char, idx) => {
        const possible = positions.get(char) ?? [];
        possible.forEach((point) => {
            // Shift start so `word[idx]` lands exactly on the existing matching char.
            const x = point.vertical ? point.x : point.x - idx;
            const y = point.vertical ? point.y - idx : point.y;
            const right = point.vertical ? point.x : point.x - idx + word.length - 1;
            const bottom = point.vertical ? point.y - idx + word.length - 1 : point.y;
            if (
                x >= 0 &&
                y >= 0 &&
                bottom < puzzle.config.height &&
                (right < puzzle.config.width ||
                    (puzzle.config.wrapping && x < puzzle.config.width)) &&
                fits(puzzle, word, point.vertical, x, y)
            ) {
                options.push(copyWithWord(puzzle, x, y, point.vertical, word));
            }
        });
    });
    return options;
};

const puzzleDensity = (puzzle: PuzzleState) => {
    const letters = Array.from(puzzle.words).reduce((sum, word) => sum + word.length, 0);
    return letters / puzzle.chars.length;
};

const getFilledCells = (puzzle: PuzzleState) =>
    puzzle.chars.reduce((count, char) => count + (char === ' ' ? 0 : 1), 0);

const getBlockedCells = (puzzle: PuzzleState) => puzzle.chars.length - getFilledCells(puzzle);

const puzzleScore = (puzzle: PuzzleState, objective: CrosswordObjective) => {
    const density = puzzleDensity(puzzle);
    const wordCount = puzzle.words.size;
    if (objective === "mini-coverage") {
        const filledCells = getFilledCells(puzzle);
        // Mini objective: prioritize word count first, then coverage as tiebreaker.
        // A 6-word grid with slightly less coverage beats a dense 5-word grid.
        return wordCount * 2000 + filledCells * 200 + density * 50;
    }
    // Default objective: prioritize number of placed words first; density is a tiebreaker.
    return wordCount * 100 + density * 50;
};

const isPuzzleBetter = (
    candidate: PuzzleState,
    best: PuzzleState | null,
    objective: CrosswordObjective
): boolean => {
    if (!best) return true;

    if (objective === "word-count") {
        // Preserve classic behavior: only treat it as improvement if we place more words.
        return candidate.words.size > best.words.size;
    }

    const candidateScore = puzzleScore(candidate, objective);
    const bestScore = puzzleScore(best, objective);
    if (candidateScore !== bestScore) return candidateScore > bestScore;

    const candidateBlocked = getBlockedCells(candidate);
    const bestBlocked = getBlockedCells(best);
    if (candidateBlocked !== bestBlocked) return candidateBlocked < bestBlocked;

    const candidateWords = candidate.words.size;
    const bestWords = best.words.size;
    if (candidateWords !== bestWords) return candidateWords > bestWords;

    return puzzleDensity(candidate) > puzzleDensity(best);
};

const computeLetterFrequency = (words: string[]): Map<string, number> => {
    const freq = new Map<string, number>();
    for (const word of words) {
        const unique = new Set(word.split(''));
        for (const letter of unique) {
            freq.set(letter, (freq.get(letter) ?? 0) + 1);
        }
    }
    return freq;
};

const sortWordsForPlacement = (words: string[]): string[] => {
    const freq = computeLetterFrequency(words);
    const score = (w: string) =>
        [...new Set(w.split(''))].reduce((s, l) => s + (freq.get(l) ?? 0), 0);
    // Words with higher shared-letter frequency tend to create denser layouts.
    return [...words].sort((a, b) => {
        const scoreDiff = score(b) - score(a);
        if (scoreDiff !== 0) return scoreDiff;
        return b.length - a.length;
    });
};

const scoreWordByCrossPotential = (word: string, freq: Map<string, number>) =>
    [...new Set(word.split(''))].reduce((s, l) => s + (freq.get(l) ?? 0), 0);

const shuffle = <T>(arr: T[]): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

const countCrossingPoints = (puzzle: PuzzleState): number => {
    let total = 0;
    for (const points of computePositions(puzzle).values()) {
        total += points.length;
    }
    return total;
};

const generatePuzzle = (
    puzzle: PuzzleState,
    words: string[],
    tried: string[] = [],
    objective: CrosswordObjective = "word-count",
): PuzzleState => {
    if (words.length === 0) return puzzle;
    const [head, ...tail] = words;
    if (puzzle.words.has(head)) {
        return generatePuzzle(puzzle, tail, tried, objective);
    }

    const options = addWordToPuzzle(puzzle, head);
    if (options.length === 0) {
        return generatePuzzle(puzzle, tail, [...tried, head], objective);
    }

    let next: PuzzleState;
    if (objective === "mini-coverage" && options.length > 1) {
        // For mini: pick the placement that maximizes remaining crossing points.
        // This greedy lookahead avoids early placements that seal off the grid,
        // increasing the probability of fitting a 6th or 7th word.
        // Among tied options, pick randomly to preserve run diversity.
        const scored = options.map((opt) => ({ opt, score: countCrossingPoints(opt) }));
        const maxScore = Math.max(...scored.map((s) => s.score));
        const best = scored.filter((s) => s.score === maxScore);
        next = best[Math.floor(Math.random() * best.length)].opt;
    } else {
        // Random option keeps each run diverse and helps avoid repeated local optima.
        next = options[Math.floor(Math.random() * options.length)];
    }

    return generatePuzzle(next, [...tried, ...tail], [], objective);
};

const MAX_DRY_RUNS = 4;

const generateAndFinalize = (
    puzzle: PuzzleState,
    words: string[],
    objective: CrosswordObjective
) => {
    let base = puzzle;
    let dryRuns = 0;
    const maxDryRuns = objective === "mini-coverage" ? MAX_DRY_RUNS + 4 : MAX_DRY_RUNS;
    // Continue until no improvement across several consecutive dry runs.
    while (dryRuns < maxDryRuns) {
        const result = generatePuzzle(base, shuffle(words), [], objective);
        if (isPuzzleBetter(result, base, objective)) {
            base = result;
            dryRuns = 0;
        } else {
            dryRuns++;
        }
    }
    return base;
};

const initialPuzzle = (
    emptyPuzzle: PuzzleState,
    word: string,
    vertical: boolean,
    center: boolean,
): PuzzleState => {
    if (!center) {
        if (vertical) {
            const x = Math.floor(Math.random() * emptyPuzzle.config.width);
            const y = Math.floor(
                Math.random() *
                Math.max(1, emptyPuzzle.config.height - word.length + 1),
            );
            return copyWithWord(emptyPuzzle, x, y, vertical, word);
        }
        const x = Math.floor(
            Math.random() * Math.max(1, emptyPuzzle.config.width - word.length + 1),
        );
        const y = Math.floor(Math.random() * emptyPuzzle.config.height);
        return copyWithWord(emptyPuzzle, x, y, vertical, word);
    }
    if (vertical) {
        return copyWithWord(
            emptyPuzzle,
            Math.floor(emptyPuzzle.config.width / 2),
            Math.floor((emptyPuzzle.config.height - word.length) / 2),
            vertical,
            word,
        );
    }
    return copyWithWord(
        emptyPuzzle,
        Math.floor((emptyPuzzle.config.width - word.length) / 2),
        Math.floor(emptyPuzzle.config.height / 2),
        vertical,
        word,
    );
};

const generateFromInitialWord = (
    initialWord: string,
    list: string[],
    config: PuzzleConfig,
    objective: CrosswordObjective
) => {
    const emptyPuzzle = createEmptyPuzzle(config);
    // For mini 5x5 grids, center the seed word so it has equal crossing space in all directions.
    // Random placement risks putting the seed at an edge, cutting off half the grid for future words.
    const isMiniGrid = config.width === 5 && config.height === 5;
    const startingPuzzles = [
        initialPuzzle(emptyPuzzle, initialWord, false, isMiniGrid),
        initialPuzzle(emptyPuzzle, initialWord, true, isMiniGrid),
    ];
    return startingPuzzles.map((p) => generateAndFinalize(p, list, objective));
};

export const annotatePuzzle = (puzzle: PuzzleState, clueMap: Map<string, string>): AnnotatedWord[] => {
    const annotations: AnnotatedWord[] = [];
    let index = 0;
    const { width, height } = puzzle.config;
    const maxLen = Math.max(width, height);
    const readWord = (x: number, y: number, vertical: boolean) => {
        const chars: string[] = [];
        for (let c = 0; c < maxLen; c += 1) {
            const char = vertical ? getChar(puzzle, x, y + c) : getChar(puzzle, x + c, y);
            if (char.trim() === '') break;
            chars.push(char);
        }
        return chars.join('');
    };

    for (let x = 0; x < width; x += 1) {
        for (let y = 0; y < height; y += 1) {
            if (isEmpty(puzzle, x, y)) continue;
            const vertical = isEmpty(puzzle, x, y - 1);
            const horizontal = isEmpty(puzzle, x - 1, y);
            if (!vertical && !horizontal) continue;
            const vWord = readWord(x, y, true);
            const hWord = readWord(x, y, false);
            if (vertical && vWord.length > 1) {
                index += 1;
                const clue = clueMap?.get(vWord.toUpperCase());
                annotations.push({ index, vertical: true, word: vWord, start: { x, y }, clue });
            }
            if (horizontal && hWord.length > 1) {
                index += 1;
                const clue = clueMap?.get(hWord.toUpperCase());
                annotations.push({ index, vertical: false, word: hWord, start: { x, y }, clue });
            }
        }
    }
    return annotations;
};

const puzzleToRows = (puzzle: PuzzleState) => {
    const rows: string[] = [];
    for (let y = 0; y < puzzle.config.height; y += 1) {
        const row: string[] = [];
        for (let x = 0; x < puzzle.config.width; x += 1) {
            const char = getChar(puzzle, x, y);
            row.push(char === ' ' ? '#' : char);
        }
        rows.push(row.join(''));
    }
    return rows;
};

const SEED_COUNT = 18;

const selectSeedWords = (words: string[], seedCount: number): string[] => {
    if (words.length <= seedCount) return words;
    const short = words.filter((w) => w.length <= 5);
    const medium = words.filter((w) => w.length >= 6 && w.length <= 8);
    const long = words.filter((w) => w.length >= 9);

    let seeds: string[];
    if (medium.length === 0 && long.length === 0) {
        // All words are short (e.g. mini 5x5). Sub-divide by exact length so seeds explore
        // different grid topologies: starting with a 3-letter word leaves more open cells and
        // often unlocks configurations that a 5-letter seed can't reach.
        const by5 = short.filter((w) => w.length >= 5);
        const by4 = short.filter((w) => w.length === 4);
        const by3 = short.filter((w) => w.length === 3);
        const byGroup = Math.max(1, Math.floor(seedCount / 3));
        seeds = [
            ...by5.slice(0, byGroup),
            ...by4.slice(0, byGroup),
            ...by3.slice(0, byGroup),
        ];
    } else {
        // Seed diversity by length band improves exploration breadth.
        const byGroup = Math.max(1, Math.floor(seedCount / 3));
        seeds = [
            ...short.slice(0, byGroup),
            ...medium.slice(0, byGroup),
            ...long.slice(0, byGroup),
        ];
    }

    const seen = new Set(seeds);
    if (seeds.length < seedCount) {
        for (const word of words) {
            if (seen.has(word)) continue;
            seeds.push(word);
            seen.add(word);
            if (seeds.length >= seedCount) break;
        }
    }
    return seeds.slice(0, seedCount);
};

type GetCrosswordOptions = {
    maxIterations?: number;
    objective?: CrosswordObjective;
};

export const getCrossword = async (
    params: {
        words: WordsType,
        gridSize: number,
    },
    options: GetCrosswordOptions = {},
) => {
    const rawWords = params.words.entries.map((word: string) => word.toUpperCase());

    if (rawWords.length === 0) return { grid: [], annotations: [] };



    // Runtime guard: keep candidate count bounded; upstream logic pre-optimizes this pool.
    const MAX_WORD_CANDIDATES = 150;
    const sorted = sortWordsForPlacement(rawWords);
    const words = sorted.slice(0, Math.min(MAX_WORD_CANDIDATES, sorted.length));
    const seedWords = selectSeedWords(words, Math.min(SEED_COUNT, words.length));

    const maxIterations = options.maxIterations ?? 100;
    const objective = options.objective ?? "word-count";

    let bestPuzzle: PuzzleState | null = null;
    let bestScore = 0;

    const config: PuzzleConfig = {
        width: params.gridSize,
        height: params.gridSize,
    };

    for (let i = 0; i < maxIterations; i++) {
        // Rotate through seed words to explore different starting topologies.
        const seed = seedWords[i % seedWords.length];
        const rest = words.filter(w => w !== seed);
        const generated = generateFromInitialWord(seed, rest, config, objective);

        for (const p of generated) {
            const score = puzzleScore(p, objective);
            if (!bestPuzzle || score > bestScore) {
                bestPuzzle = p;
                bestScore = score;
            }
        }
    }

    if (!bestPuzzle) return { grid: [], annotations: [] };

    const letterFreq = computeLetterFrequency(words);
    // Final compaction passes: try to place short, high-cross-potential words not yet placed.
    const shortUnplaced = sorted
        .filter(w => w.length <= 7 && !bestPuzzle!.words.has(w))
        .sort((a, b) => {
            const scoreDiff = scoreWordByCrossPotential(b, letterFreq) - scoreWordByCrossPotential(a, letterFreq);
            if (scoreDiff !== 0) return scoreDiff;
            return a.length - b.length;
        });

    const shortRoundOne = shortUnplaced.slice(0, 70);
    if (shortRoundOne.length > 0) {
        bestPuzzle = generateAndFinalize(bestPuzzle, shortRoundOne, objective);
    }

    const shortRoundTwo = shortUnplaced.slice(70, 140).filter(w => !bestPuzzle!.words.has(w));
    if (shortRoundTwo.length > 0) {
        bestPuzzle = generateAndFinalize(bestPuzzle, shortRoundTwo, objective);
    }

    const shortRoundThree = shortUnplaced.slice(140, 200).filter(w => !bestPuzzle!.words.has(w));
    if (shortRoundThree.length > 0) {
        bestPuzzle = generateAndFinalize(bestPuzzle, shortRoundThree, objective);
    }

    // if (params.fillClues) {
    //     const themeWordCount = bestPuzzle.words.size;
    //     const maxFillWords = Math.ceil(themeWordCount * 0.3);
    //     const fillWords = sortWordsForPlacement(
    //         params.fillClues.entries
    //             .map((e: { word: string }) => e.word.toUpperCase())
    //             .filter((w: string) => !bestPuzzle!.words.has(w))
    //     ).slice(0, maxFillWords);
    //     if (fillWords.length > 0) {
    //         bestPuzzle = generateAndFinalize(bestPuzzle, fillWords);
    //     }
    // }

    const puzzle: PuzzleState = bestPuzzle;
    const rows = puzzleToRows(puzzle);

    return {
        grid: rows,
        puzzle,
        puzzleDensity: puzzleDensity(puzzle),
    };
};
