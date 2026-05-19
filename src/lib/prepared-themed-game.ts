import { Difficulty } from "@/server/logic/types";
import { CrosswordGameConfig, TriviaGameConfig } from "@/store/atoms/common";

const TRIVIA_STORAGE_KEY = "prepared-themed-trivia";
const CROSSWORD_STORAGE_KEY = "prepared-themed-crossword";

type StoredPreparedTriviaGame = {
  preparedToken: string;
  topic: string;
  language: string;
  difficulty: Difficulty;
  gameConfig: TriviaGameConfig;
};

type StoredPreparedCrosswordGame = {
  preparedToken: string;
  topic: string;
  language: string;
  difficulty: Difficulty;
  gameConfig: CrosswordGameConfig;
};

const canUseStorage = (): boolean => typeof window !== "undefined";

const readStorage = <T>(key: string): T | null => {
  if (!canUseStorage()) {
    return null;
  }

  try {
    const value = window.sessionStorage.getItem(key);
    if (!value) {
      return null;
    }

    return JSON.parse(value) as T;
  } catch {
    return null;
  }
};

const writeStorage = (key: string, value: unknown): void => {
  if (!canUseStorage()) {
    return;
  }

  window.sessionStorage.setItem(key, JSON.stringify(value));
};

const clearStorage = (key: string): void => {
  if (!canUseStorage()) {
    return;
  }

  window.sessionStorage.removeItem(key);
};

export const readPreparedTriviaState = (): StoredPreparedTriviaGame | null =>
  readStorage<StoredPreparedTriviaGame>(TRIVIA_STORAGE_KEY);

export const writePreparedTriviaState = (value: StoredPreparedTriviaGame): void => {
  writeStorage(TRIVIA_STORAGE_KEY, value);
};

export const clearPreparedTriviaState = (): void => {
  clearStorage(TRIVIA_STORAGE_KEY);
};

export const readPreparedCrosswordState = (): StoredPreparedCrosswordGame | null =>
  readStorage<StoredPreparedCrosswordGame>(CROSSWORD_STORAGE_KEY);

export const writePreparedCrosswordState = (value: StoredPreparedCrosswordGame): void => {
  writeStorage(CROSSWORD_STORAGE_KEY, value);
};

export const clearPreparedCrosswordState = (): void => {
  clearStorage(CROSSWORD_STORAGE_KEY);
};

export const canRestorePreparedThemedState = (params: {
  isAuthenticated: boolean;
  dailyStatusLoaded: boolean;
  guestThemedTrialAvailable: boolean;
}): boolean => {
  if (params.isAuthenticated) {
    return true;
  }

  if (!params.dailyStatusLoaded) {
    return false;
  }

  return params.guestThemedTrialAvailable;
};
