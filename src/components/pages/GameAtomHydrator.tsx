'use client';

import { crosswordAtom } from '@/store/atoms/crosswordAtom';
import { triviaAtom } from '@/store/atoms/triviaAtom';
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
  const setCrosswordData = useSetAtom(crosswordAtom);
  const setTriviaData = useSetAtom(triviaAtom);

  useEffect(() => {
      const cleanedExploreCrosswordTopics =
        initialExploreCrosswordTopics?.filter(
          (topic) => typeof topic === 'string' && topic.length > 0
        ) ?? null;

    setCrosswordData((prev) => {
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

    const cleanedExploreTriviaTopics =
        initialExploreTriviaTopics?.filter(
          (topic) => typeof topic === 'string' && topic.length > 0
        ) ?? null;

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
  }, [initialLoaded, initialExploreCrosswordTopics, initialExploreTriviaTopics, setCrosswordData, setTriviaData]);

  return children;
};

export default GameAtomHydrator;
