'use client'

import { Toast } from '@base-ui/react/toast'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { useHydrateAtoms } from 'jotai/utils'

import type { InitialGameHydration } from '@/lib/game-topic-hydration'
import { createAppORPC } from '@/lib/orpc/client'
import {
  crosswordDailyAtom,
  crosswordThemedAtom,
  emptyCrosswordDailyData,
  emptyCrosswordThemedData,
} from '@/store/atoms/crosswordAtom'
import type { CrosswordData } from '@/store/atoms/commonCrosswordTypes'
import {
  emptyTriviaDailyData,
  emptyTriviaThemedData,
  triviaDailyAtom,
  triviaThemedAtom,
  type TriviaData,
} from '@/store/atoms/triviaAtom'

import { OrpcProvider } from './OrpcProvider'

type AppProvidersProps = {
  children: React.ReactNode
  initialGameHydration: InitialGameHydration
}

const hydrateCrosswordData = (
  data: CrosswordData,
  gameLanguage: InitialGameHydration['gameLanguage'],
  topics: string[],
): CrosswordData => ({
  ...data,
  language: gameLanguage,
  exploreTopics: {
    loaded: true,
    topics: [...topics],
  },
})

const hydrateTriviaData = (
  data: TriviaData,
  gameLanguage: InitialGameHydration['gameLanguage'],
  topics: string[],
): TriviaData => ({
  ...data,
  language: gameLanguage,
  exploreTopics: {
    loaded: true,
    topics: [...topics],
  },
})

const AppStateHydrator = ({
  children,
  initialGameHydration,
}: AppProvidersProps) => {
  const { gameLanguage, crosswordTopics, triviaTopics } = initialGameHydration

  useHydrateAtoms([
    [
      crosswordThemedAtom,
      hydrateCrosswordData(emptyCrosswordThemedData, gameLanguage, crosswordTopics),
    ],
    [
      crosswordDailyAtom,
      hydrateCrosswordData(emptyCrosswordDailyData, gameLanguage, crosswordTopics),
    ],
    [
      triviaThemedAtom,
      hydrateTriviaData(emptyTriviaThemedData, gameLanguage, triviaTopics),
    ],
    [
      triviaDailyAtom,
      hydrateTriviaData(emptyTriviaDailyData, gameLanguage, triviaTopics),
    ],
  ])

  return children
}

export const AppProviders = ({
  children,
  initialGameHydration,
}: AppProvidersProps) => {
  const [queryClient] = useState(() => new QueryClient())
  const [orpc] = useState(() => createAppORPC())
  const toastManager = Toast.createToastManager()

  return (
    <OrpcProvider value={orpc}>
      <QueryClientProvider client={queryClient}>
        <AppStateHydrator initialGameHydration={initialGameHydration}>
          <Toast.Provider toastManager={toastManager}>{children}</Toast.Provider>
        </AppStateHydrator>
      </QueryClientProvider>
    </OrpcProvider>
  )
}
