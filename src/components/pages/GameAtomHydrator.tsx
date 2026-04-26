'use client';

import { TOPICS } from '@/components/pages/Topics';
import { triviaDailyAtom, triviaThemedAtom } from '@/store/atoms/triviaAtom';
import { crosswordDailyAtom, crosswordThemedAtom } from '@/store/atoms/crosswordAtom';
import { useSetAtom } from 'jotai';
import { useLayoutEffect, useMemo } from 'react';
import { useLocale } from 'next-intl';

type GameAtomHydratorProps = {
  children: React.ReactNode;
};

const areStringArraysEqual = (a: string[] | null, b: string[] | null) => {
  if (a === null || b === null) {
    return a === b;
  }

  if (a.length !== b.length) {
    return false;
  }

  return a.every((value, index) => value === b[index]);
};

const TOPICS_PER_GAME = 10;
const SUPPORTED_GAME_LANGUAGES = ['en', 'es'] as const;

const normalizeGameLanguage = (locale: string) => (locale.startsWith('es') ? 'es' : 'en');

const isSupportedGameLanguage = (language: string) =>
  SUPPORTED_GAME_LANGUAGES.includes(language as (typeof SUPPORTED_GAME_LANGUAGES)[number]);

const getRandomTopics = (topicNames: string[], count: number): string[] => {
  const shuffledTopics = [...topicNames];

  for (let i = shuffledTopics.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledTopics[i], shuffledTopics[j]] = [shuffledTopics[j], shuffledTopics[i]];
  }

  return shuffledTopics.slice(0, count);
};

const GameAtomHydrator = ({ children }: GameAtomHydratorProps) => {
  const setThemedCrosswordData = useSetAtom(crosswordThemedAtom);
  const setDailyCrosswordData = useSetAtom(crosswordDailyAtom);
  const setThemedTriviaData = useSetAtom(triviaThemedAtom);
  const setDailyTriviaData = useSetAtom(triviaDailyAtom);

  const locale = useLocale();
  const gameLanguage = useMemo(() => normalizeGameLanguage(locale), [locale]);
  const topicNames = useMemo(
    () =>
      Array.from(
        new Set(
          TOPICS.map((topic) => (gameLanguage === 'es' ? topic.es : topic.en)).filter(
            (name) => name.length > 0
          )
        )
      ),
    [gameLanguage]
  );
  const crosswordTopics = useMemo(() => getRandomTopics(topicNames, TOPICS_PER_GAME), [topicNames]);
  const triviaTopics = useMemo(() => getRandomTopics(topicNames, TOPICS_PER_GAME), [topicNames]);
  
  useLayoutEffect(() => {
    const updateCrosswordTopics = (setCrosswordState: typeof setThemedCrosswordData) => {
      setCrosswordState((prev) => {
        const loadedChanged = prev.exploreTopics.loaded !== true;
        const exploreCrosswordTopicsChanged = !areStringArraysEqual(
          prev.exploreTopics.topics,
          crosswordTopics
        );
        const shouldInitializeLanguage = loadedChanged || !isSupportedGameLanguage(prev.language);

        if (!loadedChanged && !exploreCrosswordTopicsChanged && !shouldInitializeLanguage) {
          return prev;
        }

        return {
          ...prev,
          language: shouldInitializeLanguage ? gameLanguage : prev.language,
          exploreTopics: {
            loaded: true,
            topics: crosswordTopics,
          },
        };
      });
    };

    updateCrosswordTopics(setThemedCrosswordData);
    updateCrosswordTopics(setDailyCrosswordData);

    const updateTriviaTopics = (setTriviaData: typeof setThemedTriviaData) => {
      setTriviaData((prev) => {
        const loadedChanged = prev.exploreTopics.loaded !== true;
        const exploreTriviaTopicsChanged = !areStringArraysEqual(
          prev.exploreTopics.topics,
          triviaTopics
        );
        const shouldInitializeLanguage = loadedChanged || !isSupportedGameLanguage(prev.language);

        if (!loadedChanged && !exploreTriviaTopicsChanged && !shouldInitializeLanguage) {
          return prev;
        }

        return {
          ...prev,
          language: shouldInitializeLanguage ? gameLanguage : prev.language,
          exploreTopics: {
            loaded: true,
            topics: triviaTopics,
          },
        };
      });
    };

    updateTriviaTopics(setThemedTriviaData);
    updateTriviaTopics(setDailyTriviaData);
  }, [
    crosswordTopics,
    triviaTopics,
    setDailyCrosswordData,
    setDailyTriviaData,
    setThemedCrosswordData,
    setThemedTriviaData,
    gameLanguage,
  ]);

  return children;
};

export default GameAtomHydrator;
