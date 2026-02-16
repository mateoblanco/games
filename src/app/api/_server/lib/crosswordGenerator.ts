import { ClueEntriesType } from "../logic/crossword/types";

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
    const { width, height } = puzzle.config;
    const points: CharPoint[] = [];
    for (let index = 0; index < puzzle.chars.length; index += 1) {
        const char = puzzle.chars[index];
        if (char === ' ') continue;
        const x = index % width;
        const y = Math.floor(index / width);
        const horizontal =
            isEmpty(puzzle, x + 1, y) &&
            isEmpty(puzzle, x - 1, y) &&
            ((isEmpty(puzzle, x + 1, y + 1) &&
                isEmpty(puzzle, x + 1, y - 1) &&
                x < width - 1) ||
                (isEmpty(puzzle, x - 1, y + 1) &&
                    isEmpty(puzzle, x - 1, y - 1) &&
                    x > 0));
        const vertical =
            isEmpty(puzzle, x, y + 1) &&
            isEmpty(puzzle, x, y - 1) &&
            ((isEmpty(puzzle, x + 1, y + 1) &&
                isEmpty(puzzle, x - 1, y + 1) &&
                y < height - 1) ||
                (isEmpty(puzzle, x + 1, y - 1) &&
                    isEmpty(puzzle, x - 1, y - 1) &&
                    y > 0));

        if (horizontal) points.push({ char, x, y, vertical: false });
        if (vertical) points.push({ char, x, y, vertical: true });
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

const generatePuzzle = (
    puzzle: PuzzleState,
    words: string[],
    tried: string[] = [],
): PuzzleState => {
    if (words.length === 0) return puzzle;
    const [head, ...tail] = words;
    if (puzzle.words.has(head)) {
        return generatePuzzle(puzzle, tail, tried);
    }

    const options = addWordToPuzzle(puzzle, head);
    if (options.length === 0) {
        return generatePuzzle(puzzle, tail, [...tried, head]);
    }
    const next = options[Math.floor(Math.random() * options.length)];
    return generatePuzzle(next, [...tried, ...tail], []);
};

const generateAndFinalize = (puzzle: PuzzleState, words: string[]) => {
    let base = puzzle;
    let finalPuzzle = generatePuzzle(base, words, []);
    while (finalPuzzle.words.size > base.words.size) {
        base = finalPuzzle;
        finalPuzzle = generatePuzzle(base, words, []);
    }
    return finalPuzzle;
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

const generateFromInitialWord = (initialWord: string, list: string[], config: PuzzleConfig) => {
    const emptyPuzzle = createEmptyPuzzle(config);
    const startingPuzzles = [
        initialPuzzle(emptyPuzzle, initialWord, false, false),
        initialPuzzle(emptyPuzzle, initialWord, true, false),
    ];
    return startingPuzzles.map((p) => generateAndFinalize(p, list));
};

const annotatePuzzle = (puzzle: PuzzleState, clueMap?: Map<string, string>): AnnotatedWord[] => {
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

// const config: PuzzleConfig = {
//     width: 15,
//     height: 15,
// };

type GetCrosswordOptions = {
    maxIterations?: number;
    densityThreshold?: number;
    batchSize?: number;
};

export const getCrossword = async (
    params: {
        clues: ClueEntriesType,
        maxWordLength: number,
    },
    options: GetCrosswordOptions = {},
) => {
    const words = params.clues.entries.map((clue: { word: string }) => clue.word.toUpperCase());

    if (words.length === 0) return [];

    // Create a map of word -> clue for quick lookup (moved before iteration loop)
    const clueMap = new Map<string, string>();
    params.clues.entries.forEach((entry: { word: string; clue: string }) => {
        clueMap.set(entry.word.toUpperCase(), entry.clue);
    });

    // Configuration with defaults
    const maxIterations = options.maxIterations ?? 300;
    const densityThreshold = options.densityThreshold ?? 0.95;
    const batchSize = options.batchSize ?? 20;

    let bestPuzzle: PuzzleState | null = null;
    let bestDensity = 0;

    const config: PuzzleConfig = {
        width: params.maxWordLength,
        height: params.maxWordLength,
    };

    // Helper function to process a single iteration
    const processIteration = (): PuzzleState[] => {
        return generateFromInitialWord(words[0], words.slice(1), config);
    };

    // Process iterations in parallel batches
    const processBatch = async (batchStart: number, batchEnd: number): Promise<void> => {
        const batchPromises = Array.from({ length: batchEnd - batchStart }, () =>
            Promise.resolve(processIteration())
        );
        const batchResults = await Promise.all(batchPromises);

        for (const generated of batchResults) {
            for (const p of generated) {
                // Cache density calculation
                const density = puzzleDensity(p);
                if (!bestPuzzle || density > bestDensity) {
                    bestPuzzle = p;
                    bestDensity = density;

                    // Early termination if threshold is met
                    if (bestDensity >= densityThreshold) {
                        return;
                    }
                }
            }
        }
    };

    // Process all iterations in batches
    for (let i = 0; i < maxIterations; i += batchSize) {
        const batchEnd = Math.min(i + batchSize, maxIterations);
        await processBatch(i, batchEnd);

        // Check for early termination after each batch
        if (bestDensity >= densityThreshold) {
            break;
        }
    }

    if (!bestPuzzle) return { grid: [], annotations: [] };

    const puzzle: PuzzleState = bestPuzzle;

    const annotations = annotatePuzzle(puzzle, clueMap);
    const rows = puzzleToRows(puzzle);

    // console.log(`Best puzzle density: ${(bestDensity * 100).toFixed(2)}%`);

    // Return raw data so you can inspect via API without adapting the frontend
    return {
        grid: rows,
        annotations,
        puzzleDensity: bestDensity
    };
};

