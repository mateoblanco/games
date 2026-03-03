'use client';

import { triviaDailyAtom, triviaThemedAtom } from '@/store/atoms/triviaAtom';
import { crosswordDailyAtom, crosswordThemedAtom } from '@/store/atoms/crosswordAtom';
import { useSetAtom } from 'jotai';
import { useEffect } from 'react';

type GameAtomHydratorProps = {
  children: React.ReactNode;
  initialLoaded: boolean;
  initialExploreCrosswordTopics: string[] | null;
  initialExploreTriviaTopics: string[] | null;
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

const GameAtomHydrator = ({
  children,
  initialLoaded,
  initialExploreCrosswordTopics,
  initialExploreTriviaTopics,
}: GameAtomHydratorProps) => {
  const setThemedCrosswordData = useSetAtom(crosswordThemedAtom);
  const setDailyCrosswordData = useSetAtom(crosswordDailyAtom);
  const setThemedTriviaData = useSetAtom(triviaThemedAtom);
  const setDailyTriviaData = useSetAtom(triviaDailyAtom);

  useEffect(() => {
      const cleanedExploreCrosswordTopics =
        initialExploreCrosswordTopics?.filter(
          (topic) => typeof topic === 'string' && topic.length > 0
        ) ?? null;

    const updateCrosswordTopics = (setCrosswordState: typeof setThemedCrosswordData) => {
      setCrosswordState((prev) => {
        const loadedChanged = prev.exploreTopics.loaded !== initialLoaded;
        const exploreCrosswordTopicsChanged = !areStringArraysEqual(
          prev.exploreTopics.topics,
          cleanedExploreCrosswordTopics
        );

        if (!loadedChanged && !exploreCrosswordTopicsChanged) {
          return prev;
        }

        return {
          ...prev,
          exploreTopics: {
            loaded: initialLoaded,
            topics: cleanedExploreCrosswordTopics,
          },
        };
      });
    };

    updateCrosswordTopics(setThemedCrosswordData);
    updateCrosswordTopics(setDailyCrosswordData);

    const cleanedExploreTriviaTopics =
        initialExploreTriviaTopics?.filter(
          (topic) => typeof topic === 'string' && topic.length > 0
        ) ?? null;

    const updateTriviaTopics = (setTriviaData: typeof setThemedTriviaData) => {
      setTriviaData((prev) => {
        const loadedChanged = prev.exploreTopics.loaded !== initialLoaded;
        const exploreTriviaTopicsChanged = !areStringArraysEqual(
          prev.exploreTopics.topics,
          cleanedExploreTriviaTopics
        );

        if (!loadedChanged && !exploreTriviaTopicsChanged) {
          return prev;
        }

        return {
          ...prev,
          exploreTopics: {
            loaded: initialLoaded,
            topics: cleanedExploreTriviaTopics,
          },
        };
      });
    };

    updateTriviaTopics(setThemedTriviaData);
    updateTriviaTopics(setDailyTriviaData);
  }, [
    initialLoaded,
    initialExploreCrosswordTopics,
    initialExploreTriviaTopics,
    setDailyCrosswordData,
    setDailyTriviaData,
    setThemedCrosswordData,
    setThemedTriviaData,
  ]);

  return children;
};

export default GameAtomHydrator;
