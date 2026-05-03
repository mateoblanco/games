import { atom } from "jotai";
import { Difficulty, TopicCategory } from "@/server/logic/types";
import { GameData, GameMode, TimerMode, TriviaGameConfig, TriviaPowerUp } from "./common";

export type TriviaQuestionStatus = "idle" | "answered" | "timed_out" | "advancing";

export type TriviaAnswer = {
  id: string;
  answer: string;
  isCorrect?: boolean;
};

export type TriviaQuestion = {
  id: string;
  category: TopicCategory | null;
  question: string;
  answers: TriviaAnswer[];
  userAnswerId: string | null;
  userRepeatAnswerId: string | null;
  revealedCorrectAnswerId: string | null;
  hiddenAnswerIds: string[];
  status: TriviaQuestionStatus;
  timeUp: boolean;
  powerUp: TriviaPowerUp | null;
  isResolved: boolean;
};

export enum TriviaFinishedGame {
  GIVE_UP = "Give Up",
  FINISHED = "Finished",
}

export type TriviaScoreSnapshot = {
  correctAnswers: number;
  totalQuestions: number;
  points: number;
  result: string;
  medal: "star" | "gold" | "silver" | "bronze" | null;
  powerUpsUsed: number;
};

export type TriviaBufferedEvent = {
  eventType: "ANSWER_SUBMITTED" | "POWERUP_USED" | "QUESTION_TIMEOUT" | "WORD_CHECKED";
  eventAt: string;
  payload: unknown;
};

export type TriviaData = {
  preparedToken: string | null;
  sessionId: string | null;
  dailyAlreadyPlayed: boolean;
  dailyAvailability: "unknown" | "available" | "unavailable";
  dailyGameSelected: boolean;
  selectedDailyDate: string | null;
  dailyPlayedByDateLocale: Record<string, boolean>;
  localEvents: TriviaBufferedEvent[];
  questions: TriviaQuestion[];
  currentQuestionIndex: number;
  isSubmitting: boolean;
  finishedGame: TriviaFinishedGame | null;
  scoreSnapshot: TriviaScoreSnapshot;
  gameConfig: TriviaGameConfig;
} & GameData;

const createEmptyTriviaData = (gameMode: GameMode): TriviaData => ({
  gameMode,
  topic: "",
  language: 'en',
  exploreTopics: {
    loaded: false,
    topics: null,
  },
  difficulty: Difficulty.MEDIUM,
  preparedToken: null,
  sessionId: null,
  dailyAlreadyPlayed: false,
  dailyAvailability: "unknown",
  dailyGameSelected: false,
  selectedDailyDate: null,
  dailyPlayedByDateLocale: {},
  localEvents: [],
  questions: [],
  currentQuestionIndex: 0,
  isSubmitting: false,
  finishedGame: null,
  scoreSnapshot: {
    correctAnswers: 0,
    totalQuestions: 0,
    points: 0,
    result: "0/0",
    medal: null,
    powerUpsUsed: 0,
  },
  gameConfig: {
    timer: {
      active: false,
      mode: TimerMode.COUNTDOWN,
      seconds: 20,
    },
    powerUps: [
      {
        type: "bomb",
        active: true,
        uses: 2,
      },
      {
        type: "repeat",
        active: true,
        uses: 2,
      },
      {
        type: "skip",
        active: true,
        uses: 1,
      },
    ],
  },
});

export const emptyTriviaThemedData: TriviaData = createEmptyTriviaData("themed");
export const emptyTriviaDailyData: TriviaData = createEmptyTriviaData("daily");
export const emptyTriviaPublicData: TriviaData = createEmptyTriviaData("public");
export const emptyTriviaData: TriviaData = emptyTriviaThemedData;

export const triviaThemedAtom = atom<TriviaData>(emptyTriviaThemedData);
export const triviaDailyAtom = atom<TriviaData>(emptyTriviaDailyData);
export const triviaPublicAtom = atom<TriviaData>(emptyTriviaPublicData);

export const getTriviaAtomByMode = (mode: GameMode) => {
  if (mode === "daily") return triviaDailyAtom;
  if (mode === "public") return triviaPublicAtom;
  return triviaThemedAtom;
};
