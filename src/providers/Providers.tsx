'use client'

import { Toast } from '@base-ui/react/toast'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Provider as JotaiProvider } from 'jotai'
import { NextIntlClientProvider } from 'next-intl'
import { useState } from 'react'
import { createAppORPC } from '@/lib/orpc/client'
import { OrpcProvider } from './OrpcProvider'
import { UserProvider } from './UserProvider'

type ProvidersProps = {
  children: React.ReactNode
  locale: string
  messages: Record<string, string>
}

export const Providers = ({ children, locale, messages }: ProvidersProps) => {
  const [queryClient] = useState(() => new QueryClient())
  const [orpc] = useState(() => createAppORPC())

  const toastManager = Toast.createToastManager();


  return (
    <OrpcProvider value={orpc}>
      <NextIntlClientProvider locale={locale} messages={messages} timeZone="UTC">
        <QueryClientProvider client={queryClient}>
          <JotaiProvider>
            <UserProvider locale={locale}>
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
