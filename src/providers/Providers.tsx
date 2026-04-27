'use client'

import { Toast } from '@base-ui/react/toast'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createStore, Provider as JotaiProvider } from 'jotai'
import { NextIntlClientProvider } from 'next-intl'
import { useState } from 'react'
import type { AbstractIntlMessages } from 'next-intl'
import { createAppORPC } from '@/lib/orpc/client'
import { OrpcProvider } from './OrpcProvider'
import { UserProvider } from './UserProvider'
import type { UserProfileSnapshot } from '@/lib/user-profile'
import type { InitialGameHydration } from '@/lib/game-topic-hydration'
import {
  crosswordDailyAtom,
  crosswordThemedAtom,
  emptyCrosswordDailyData,
  emptyCrosswordThemedData,
} from '@/store/atoms/crosswordAtom'
import {
  emptyTriviaDailyData,
  emptyTriviaThemedData,
  triviaDailyAtom,
  triviaThemedAtom,
  type TriviaData,
} from '@/store/atoms/triviaAtom'
import type { CrosswordData } from '@/store/atoms/commonCrosswordTypes'

type ProvidersProps = {
  children: React.ReactNode
  locale: string
  messages: AbstractIntlMessages
  initialUserProfile?: UserProfileSnapshot | null
  initialUserProfileClerkId?: string | null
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

export const Providers = ({
  children,
  locale,
  messages,
  initialUserProfile,
  initialUserProfileClerkId,
  initialGameHydration,
}: ProvidersProps) => {
  const [queryClient] = useState(() => new QueryClient())
  const [orpc] = useState(() => createAppORPC())
  const [jotaiStore] = useState(() => {
    const store = createStore()
    const { gameLanguage, crosswordTopics, triviaTopics } = initialGameHydration

    store.set(
      crosswordThemedAtom,
      hydrateCrosswordData(emptyCrosswordThemedData, gameLanguage, crosswordTopics),
    )
    store.set(
      crosswordDailyAtom,
      hydrateCrosswordData(emptyCrosswordDailyData, gameLanguage, crosswordTopics),
    )
    store.set(
      triviaThemedAtom,
      hydrateTriviaData(emptyTriviaThemedData, gameLanguage, triviaTopics),
    )
    store.set(
      triviaDailyAtom,
      hydrateTriviaData(emptyTriviaDailyData, gameLanguage, triviaTopics),
    )

    return store
  })

  const toastManager = Toast.createToastManager();


  return (
    <OrpcProvider value={orpc}>
      <NextIntlClientProvider key={locale} locale={locale} messages={messages} timeZone="UTC">
        <QueryClientProvider client={queryClient}>
          <JotaiProvider store={jotaiStore}>
            <UserProvider
              locale={locale}
              initialProfile={initialUserProfile}
              initialProfileClerkUserId={initialUserProfileClerkId}
            >
              <Toast.Provider toastManager={toastManager}>
                  {children}
              </Toast.Provider>
            </UserProvider>
          </JotaiProvider>
        </QueryClientProvider>
      </NextIntlClientProvider>
    </OrpcProvider>
  )
}
