import { TOPICS } from "@/components/pages/Topics";

const TOPICS_PER_GAME = 10;

export const SUPPORTED_GAME_LANGUAGES = ["en", "es"] as const;

export type SupportedGameLanguage = (typeof SUPPORTED_GAME_LANGUAGES)[number];

export type InitialGameHydration = {
    gameLanguage: SupportedGameLanguage;
    crosswordTopics: string[];
    triviaTopics: string[];
};

export const normalizeGameLanguage = (locale: string): SupportedGameLanguage => (
    locale.startsWith("es") ? "es" : "en"
);

const getUniqueTopicNames = (gameLanguage: SupportedGameLanguage): string[] => {
    return Array.from(
        new Set(
            TOPICS.map((topic) => (gameLanguage === "es" ? topic.es : topic.en)).filter(
                (name) => name.length > 0,
            ),
        ),
    );
};

const getRandomTopics = (topicNames: string[], count: number): string[] => {
    const shuffledTopics = [...topicNames];

    for (let index = shuffledTopics.length - 1; index > 0; index -= 1) {
        const nextIndex = Math.floor(Math.random() * (index + 1));
        [shuffledTopics[index], shuffledTopics[nextIndex]] = [shuffledTopics[nextIndex], shuffledTopics[index]];
    }

    return shuffledTopics.slice(0, count);
};

export const buildInitialGameHydration = (locale: string): InitialGameHydration => {
    const gameLanguage = normalizeGameLanguage(locale);
    const topicNames = getUniqueTopicNames(gameLanguage);

    return {
        gameLanguage,
        crosswordTopics: getRandomTopics(topicNames, TOPICS_PER_GAME),
        triviaTopics: getRandomTopics(topicNames, TOPICS_PER_GAME),
    };
};
