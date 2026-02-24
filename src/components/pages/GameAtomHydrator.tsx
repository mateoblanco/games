'use client';

import { crosswordAtom } from '@/store/atoms/crosswordAtom';
import { triviaAtom } from '@/store/atoms/triviaAtom';
import { useSetAtom } from 'jotai';
import { useEffect } from 'react';

type GameAtomHydratorProps = {
  children: React.ReactNode;
  initialLoaded: boolean;
  initialDailyTopic: string | null;
  initialExploreTopics: string[] | null;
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
  initialDailyTopic,
  initialExploreTopics,
}: GameAtomHydratorProps) => {
  const setCrosswordData = useSetAtom(crosswordAtom);
  const setTriviaData = useSetAtom(triviaAtom);

  useEffect(() => {
    const cleanedExploreTopics =
      initialExploreTopics?.filter(
        (topic) => typeof topic === 'string' && topic.length > 0
      ) ?? null;

    setCrosswordData((prev) => {
      const loadedChanged = prev.homeTopics.loaded !== initialLoaded;
      const dailyTopicChanged = prev.homeTopics.dailyTopic !== initialDailyTopic;
      const exploreTopicsChanged = !areStringArraysEqual(
        prev.homeTopics.exploreTopics,
        cleanedExploreTopics
      );

      if (!loadedChanged && !dailyTopicChanged && !exploreTopicsChanged) {
        return prev;
      }

      return {
        ...prev,
        homeTopics: {
          loaded: initialLoaded,
          dailyTopic: initialDailyTopic,
          exploreTopics: cleanedExploreTopics,
        },
      };
    });
    setTriviaData((prev) => {
      const loadedChanged = prev.homeTopics.loaded !== initialLoaded;
      const dailyTopicChanged = prev.homeTopics.dailyTopic !== initialDailyTopic;
      const exploreTopicsChanged = !areStringArraysEqual(
        prev.homeTopics.exploreTopics,
        cleanedExploreTopics
      );

      if (!loadedChanged && !dailyTopicChanged && !exploreTopicsChanged) {
        return prev;
      }

      return {
        ...prev,
        homeTopics: {
          loaded: initialLoaded,
          dailyTopic: initialDailyTopic,
          exploreTopics: cleanedExploreTopics,
        },
      };
    });
  }, [initialLoaded, initialDailyTopic, initialExploreTopics, setCrosswordData, setTriviaData]);

  return children;
};

export default GameAtomHydrator;
