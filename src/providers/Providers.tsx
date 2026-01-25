'use client'

import { Toast } from '@base-ui/react/toast'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Provider as JotaiProvider } from 'jotai'
import { NextIntlClientProvider } from 'next-intl'
import { useState } from 'react'

type ProvidersProps = {
  children: React.ReactNode
  locale: string
  messages: Record<string, string>
}

export const Providers = ({ children, locale, messages }: ProvidersProps) => {
  const [queryClient] = useState(() => new QueryClient())

  const toastManager = Toast.createToastManager();


  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={queryClient}>
        <JotaiProvider>
          <Toast.Provider toastManager={toastManager}>

            {children}
          </Toast.Provider>
        </JotaiProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>
  )
}