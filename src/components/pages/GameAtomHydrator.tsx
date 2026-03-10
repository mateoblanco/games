'use client';

import { TOPICS } from '@/components/Prompt/Explore/Topics';
import { triviaDailyAtom, triviaThemedAtom } from '@/store/atoms/triviaAtom';
import { crosswordDailyAtom, crosswordThemedAtom } from '@/store/atoms/crosswordAtom';
import { useSetAtom } from 'jotai';
import { useEffect, useMemo } from 'react';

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
const TOPIC_NAMES = Array.from(new Set(TOPICS.map((topic) => topic.name).filter((name) => name.length > 0)));

const getRandomTopics = (count: number): string[] => {
  const shuffledTopics = [...TOPIC_NAMES];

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
  const crosswordTopics = useMemo(() => getRandomTopics(TOPICS_PER_GAME), []);
  const triviaTopics = useMemo(() => getRandomTopics(TOPICS_PER_GAME), []);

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
  ]);

  return children;
};

export default GameAtomHydrator;
