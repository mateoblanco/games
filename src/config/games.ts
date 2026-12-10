export type GameModeKey = "daily" | "themed" | "starter" | "public";

export type PlayableGameKey = "crossword" | "miniCrossword" | "trivia";
export type GameKey = PlayableGameKey | "topics";

// OpenAI reasoning effort. Terra/Luna accept "none"; Sol's minimum is "low".
export type ReasoningEffort = "none" | "low" | "medium" | "high";

export type GameAiConfig = {
  model: string;
  temperature: number;
  /** Only applied to reasoning models (OpenAI GPT-5+/GPT-6). Omit for non-reasoning models. */
  reasoningEffort?: ReasoningEffort;
  auxiliaryModels?: {
    fillAssist?: string;
    topicAnalysis?: string;
  };
  auxiliaryTemperatures?: {
    topicAnalysis?: number;
  };
  auxiliaryReasoningEfforts?: {
    fillAssist?: ReasoningEffort;
    topicAnalysis?: ReasoningEffort;
  };
};

export type GameAccessConfig = {
  enabledModes: GameModeKey[];
  guestAllowedModes: GameModeKey[];
  authenticatedRequiredModes: GameModeKey[];
  guestDailyUnavailableWhenMissingContent: boolean;
};

export type TriviaGenerationConfig = {
  questionCount: number;
  answerCount: number;
  dailyCategoryCount: number;
  dailyQuestionsPerCategory: number;
};

export type TopicPickerGenerationConfig = {
  exploreTopicsPerGame: number;
};

export type CrosswordCapacityProfile = {
  target: number;
  min: number;
  max: number;
};

export type CrosswordGenerationProfile = {
  target: number;
  min: number;
  max: number;
  minPlacedEntries: number;
  targetMaxPlacedEntries: number;
};

export type CrosswordGenerationConfig = {
  gridSize: {
    desktop: number;
    mobile: number;
  };
  wordLength: {
    minGrid: number;
    themedPreferredMax: number;
    themedMicroPreferredMax: number;
  };
  themed: {
    minPlacedEntries: number;
    targetMaxPlacedEntries: number;
    totalDensityBudgetMs: number;
    capacityProfiles: {
      low: CrosswordCapacityProfile;
      medium: CrosswordCapacityProfile;
      high: CrosswordCapacityProfile;
    };
    /** Picks answer words only (no clues). Used by core, short-word and density phases. */
    wordModel: string;
    wordReasoningEffort?: ReasoningEffort;
    /** Writes clues only for the words that were actually placed in the grid. */
    clueModel: string;
    clueReasoningEffort?: ReasoningEffort;
    /** Words per parallel clue-writing request. */
    clueBatchSize: number;
  };
  daily: {
    profile: CrosswordGenerationProfile;
  };
};

export type MiniCrosswordGenerationConfig = {
  gridSize: number;
  maxWordLength: number;
  totalBudgetMs: number;
  maxGenerationRetries: number;
  initialCandidateMax: number;
  maxCandidates: number;
  rescueRounds: number;
  recoveryCandidateRange: {
    min: number;
    max: number;
  };
  coverage: {
    targetBlockedCells: number;
    fallbackBlockedCells: number;
  };
  playableWordThresholds: {
    hardMin: number;
    fallbackMin: number;
    minPlaced: number;
    targetPlaced: number;
  };
  daily: {
    profile: CrosswordGenerationProfile;
  };
};

export const gamesConfig = {
  trivia: {
    ai: {
      // Benchmarked Dec 2026: gpt-6.2-sol (low) was ~35% slower; gpt-6.1-terra (none) faster but easier questions.
      model: "openai/gpt-5.2",
      temperature: 0.5,
      auxiliaryModels: {
        topicAnalysis: "openai/gpt-6-luna",
      },
      auxiliaryTemperatures: {
        topicAnalysis: 0,
      },
      auxiliaryReasoningEfforts: {
        topicAnalysis: "none",
      },
    },
    generation: {
      questionCount: 12,
      answerCount: 4,
      dailyCategoryCount: 4,
      dailyQuestionsPerCategory: 3,
    },
    access: {
      enabledModes: ["daily", "themed", "starter", "public"],
      guestAllowedModes: ["daily", "themed", "starter", "public"],
      authenticatedRequiredModes: [],
      guestDailyUnavailableWhenMissingContent: true,
    },
  },
  crossword: {
    ai: {
      // Daily crossword and mini crossword generation (one call returns words + clues).
      model: "openai/gpt-5.2",
      temperature: 0.5,
      auxiliaryModels: {
        fillAssist: "openai/gpt-6-luna",
        topicAnalysis: "openai/gpt-6-luna",
      },
      auxiliaryTemperatures: {
        topicAnalysis: 0,
      },
      auxiliaryReasoningEfforts: {
        fillAssist: "low",
        topicAnalysis: "none",
      },
    },
    generation: {
      gridSize: {
        desktop: 15,
        mobile: 14,
      },
      wordLength: {
        minGrid: 3,
        themedPreferredMax: 8,
        themedMicroPreferredMax: 6,
      },
      themed: {
        minPlacedEntries: 24,
        targetMaxPlacedEntries: 30,
        totalDensityBudgetMs: 75000,
        capacityProfiles: {
          low: { target: 30, min: 18, max: 40 },
          medium: { target: 50, min: 24, max: 70 },
          high: { target: 70, min: 30, max: 100 },
        },
        // Benchmarked Dec 2026 (3 topics): gpt-5.2/none words + gpt-6.2-sol/low clues = 23–28s
        // (was 61–77s), same or more placed words. Terra for words was slower and placed fewer.
        wordModel: "openai/gpt-5.2",
        wordReasoningEffort: "none",
        clueModel: "openai/gpt-6.2-sol",
        clueReasoningEffort: "low",
        clueBatchSize: 10,
      },
      daily: {
        profile: {
          target: 70,
          min: 30,
          max: 100,
          minPlacedEntries: 24,
          targetMaxPlacedEntries: 30,
        },
      },
    },
    access: {
      enabledModes: ["daily", "themed", "starter", "public"],
      guestAllowedModes: ["daily", "themed", "starter", "public"],
      authenticatedRequiredModes: [],
      guestDailyUnavailableWhenMissingContent: true,
    },
  },
  miniCrossword: {
    // NOTE: not read at runtime today; mini generation uses crossword.ai (see crossword/config.ts).
    ai: {
      model: "openai/gpt-5.2",
      temperature: 0.5,
      auxiliaryModels: {
        fillAssist: "openai/gpt-6-luna",
      },
      auxiliaryReasoningEfforts: {
        fillAssist: "low",
      },
    },
    generation: {
      gridSize: 5,
      maxWordLength: 5,
      totalBudgetMs: 35000,
      maxGenerationRetries: 0,
      initialCandidateMax: 52,
      maxCandidates: 320,
      rescueRounds: 0,
      recoveryCandidateRange: {
        min: 10,
        max: 28,
      },
      coverage: {
        targetBlockedCells: 3,
        fallbackBlockedCells: 4,
      },
      playableWordThresholds: {
        hardMin: 5,
        fallbackMin: 5,
        minPlaced: 6,
        targetPlaced: 7,
      },
      daily: {
        profile: {
          target: 28,
          min: 14,
          max: 42,
          minPlacedEntries: 6,
          targetMaxPlacedEntries: 10,
        },
      },
    },
    access: {
      enabledModes: ["daily"],
      guestAllowedModes: ["daily"],
      authenticatedRequiredModes: [],
      guestDailyUnavailableWhenMissingContent: true,
    },
  },
  topics: {
    ai: {
      model: "openai/gpt-6-luna",
      temperature: 0.8,
      reasoningEffort: "none",
    },
    generation: {
      exploreTopicsPerGame: 10,
    },
  },
} satisfies {
  trivia: {
    ai: GameAiConfig;
    generation: TriviaGenerationConfig;
    access: GameAccessConfig;
  };
  crossword: {
    ai: GameAiConfig;
    generation: CrosswordGenerationConfig;
    access: GameAccessConfig;
  };
  miniCrossword: {
    ai: GameAiConfig;
    generation: MiniCrosswordGenerationConfig;
    access: GameAccessConfig;
  };
  topics: {
    ai: GameAiConfig;
    generation: TopicPickerGenerationConfig;
  };
};

export const gameTypeToConfigKey = (gameType: string): PlayableGameKey => {
  switch (gameType) {
    case "CROSSWORD":
      return "crossword";
    case "MINI_CROSSWORD":
      return "miniCrossword";
    case "TRIVIA":
      return "trivia";
    default:
      throw new Error(`Unsupported game type: ${gameType}`);
  }
};

export const getGameAccessConfig = (gameType: string): GameAccessConfig =>
  gamesConfig[gameTypeToConfigKey(gameType)].access;

export const isModeEnabledForGame = (gameType: string, mode: GameModeKey): boolean =>
  getGameAccessConfig(gameType).enabledModes.includes(mode);

export const canGuestAccessGameMode = (gameType: string, mode: GameModeKey): boolean =>
  getGameAccessConfig(gameType).guestAllowedModes.includes(mode);

export const requiresAuthenticatedGameMode = (gameType: string, mode: GameModeKey): boolean =>
  getGameAccessConfig(gameType).authenticatedRequiredModes.includes(mode);
