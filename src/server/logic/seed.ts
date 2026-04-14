import type { DailyDifficultyGameType } from "@/server/logic/dailyDifficulty";

const toDateKey = (value: Date): string => value.toISOString().slice(0, 10);

export const createDailySeed = (params: {
  gameType: DailyDifficultyGameType;
  locale: string;
  dailyDate: Date;
}): string => `${params.gameType}:${params.locale}:${toDateKey(params.dailyDate)}`;

const xmur3 = (value: string) => {
  let h = 1779033703 ^ value.length;

  for (let i = 0; i < value.length; i += 1) {
    h = Math.imul(h ^ value.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }

  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  };
};

const mulberry32 = (seed: number) => {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const createSeededRandom = (seed: string): (() => number) => {
  const seedNumber = xmur3(seed)();
  return mulberry32(seedNumber);
};

export const shuffleWithSeed = <T>(items: T[], seed: string): T[] => {
  const random = createSeededRandom(seed);
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
};
