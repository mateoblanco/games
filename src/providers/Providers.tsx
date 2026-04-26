'use client'

import { Toast } from '@base-ui/react/toast'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Provider as JotaiProvider } from 'jotai'
import { NextIntlClientProvider } from 'next-intl'
import { useState } from 'react'
import type { AbstractIntlMessages } from 'next-intl'
import { createAppORPC } from '@/lib/orpc/client'
import { OrpcProvider } from './OrpcProvider'
import { UserProvider } from './UserProvider'
import type { UserProfileSnapshot } from '@/lib/user-profile'

type ProvidersProps = {
  children: React.ReactNode
  locale: string
  messages: AbstractIntlMessages
  initialUserProfile?: UserProfileSnapshot | null
  initialUserProfileClerkId?: string | null
}

export const Providers = ({
  children,
  locale,
  messages,
  initialUserProfile,
  initialUserProfileClerkId,
}: ProvidersProps) => {
  const [queryClient] = useState(() => new QueryClient())
  const [orpc] = useState(() => createAppORPC())

  const toastManager = Toast.createToastManager();


  return (
    <OrpcProvider value={orpc}>
      <NextIntlClientProvider key={locale} locale={locale} messages={messages} timeZone="UTC">
        <QueryClientProvider client={queryClient}>
          <JotaiProvider>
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
