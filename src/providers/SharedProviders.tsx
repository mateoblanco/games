'use client'

import { ClerkProvider } from '@clerk/nextjs'
import { createStore, Provider as JotaiProvider } from 'jotai'
import { NextIntlClientProvider } from 'next-intl'
import { useState } from 'react'
import type { Messages } from 'use-intl'

import type { UserProfileSnapshot } from '@/lib/user-profile'

import { MixpanelBootstrap } from './MixpanelBootstrap'
import { UserProvider } from './UserProvider'

type SharedProvidersProps = {
  children: React.ReactNode
  locale: string
  messages: Messages
  initialUserProfile?: UserProfileSnapshot | null
  initialUserProfileClerkId?: string | null
}

export const SharedProviders = ({
  children,
  locale,
  messages,
  initialUserProfile,
  initialUserProfileClerkId,
}: SharedProvidersProps) => {
  const [jotaiStore] = useState(() => createStore())

  return (
    <ClerkProvider>
      <NextIntlClientProvider key={locale} locale={locale} messages={messages} timeZone="UTC">
        <JotaiProvider store={jotaiStore}>
          <UserProvider
            locale={locale}
            initialProfile={initialUserProfile}
            initialProfileClerkUserId={initialUserProfileClerkId}
          >
            <MixpanelBootstrap locale={locale} />
            {children}
          </UserProvider>
        </JotaiProvider>
      </NextIntlClientProvider>
    </ClerkProvider>
  )
}
