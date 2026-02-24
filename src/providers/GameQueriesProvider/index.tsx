import { createContext, useContext } from "react";
import { useCrosswordQueries } from "./useCrosswordQueries";
import { useTriviaQueries } from "./useTriviaQueries";

type GameQueriesContextType = {
    trivia: {
        error: boolean,
        isLoading: boolean,
        onGenerateThemedTrivia: () => Promise<void>;
        onGenerateDailyTrivia: () => Promise<void>;
        onGenerateDailyTopicTrivia: () => Promise<void>;
    },
    crossword: {
        error: boolean,
        isLoading: boolean,
        onGenerateThemedCrossword: () => Promise<void>;
        onGenerateDailyCrossword: () => Promise<void>;
        onGenerateDailyCrosswordTopic: () => Promise<void>;
    }
};

const GameQueriesContext = createContext<GameQueriesContextType>({} as GameQueriesContextType);

export const GameQueriesProvider = ({ children }: { children: React.ReactNode }) => {
    const crosswordQueries = useCrosswordQueries();
    const triviaQueries = useTriviaQueries();

    return (
        <GameQueriesContext.Provider
            value={{
                trivia: {
                    error: !!triviaQueries.error,
                    isLoading: triviaQueries.isLoading,
                    onGenerateThemedTrivia: triviaQueries.onGenerateThemedTrivia,
                    onGenerateDailyTrivia: triviaQueries.onGenerateDailyTrivia,
                    onGenerateDailyTopicTrivia: triviaQueries.onGenerateDailyTopicTrivia,
                },
                crossword: {
                    error: !!crosswordQueries.error,
                    isLoading: crosswordQueries.isLoading,
                    onGenerateThemedCrossword: crosswordQueries.onGenerateThemedCrossword,
                    onGenerateDailyCrossword: crosswordQueries.onGenerateDailyCrossword,
                    onGenerateDailyCrosswordTopic: crosswordQueries.onGenerateDailyCrosswordTopic,
                },
            }}
        >
            {children}
        </GameQueriesContext.Provider>
    );
};

export const useGameQueries = () => useContext(GameQueriesContext);
