'use client';

import { TOPICS } from '@/components/pages/Topics';
import { triviaDailyAtom, triviaThemedAtom } from '@/store/atoms/triviaAtom';
import { crosswordDailyAtom, crosswordThemedAtom } from '@/store/atoms/crosswordAtom';
import { useSetAtom } from 'jotai';
import { useEffect, useMemo } from 'react';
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
  const topicNames = useMemo(
    () =>
      Array.from(
        new Set(
          TOPICS.map((topic) => (locale.startsWith('es') ? topic.es : topic.en)).filter(
            (name) => name.length > 0
          )
        )
      ),
    [locale]
  );
  const crosswordTopics = useMemo(() => getRandomTopics(topicNames, TOPICS_PER_GAME), [topicNames]);
  const triviaTopics = useMemo(() => getRandomTopics(topicNames, TOPICS_PER_GAME), [topicNames]);
  
  useEffect(() => {
    const updateCrosswordTopics = (setCrosswordState: typeof setThemedCrosswordData) => {
      setCrosswordState((prev) => {
        const loadedChanged = prev.exploreTopics.loaded !== true;
        const exploreCrosswordTopicsChanged = !areStringArraysEqual(
          prev.exploreTopics.topics,
          crosswordTopics
        );

        if (!loadedChanged && !exploreCrosswordTopicsChanged) {
          return prev;
        }

        return {
          ...prev,
          language: locale,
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

        if (!loadedChanged && !exploreTriviaTopicsChanged) {
          return prev;
        }

        return {
          ...prev,
          language: locale,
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
    locale,
  ]);

  return children;
};

export default GameAtomHydrator;
