'use client'

import { useEffect, useRef } from 'react'

import { usePathname } from '@/i18n/navigation'
import { useUser } from '@/providers/UserProvider'
import { ensureMixpanel, getDeviceType, trackPageView } from '@/utils/mixpanel/mixpanel'

type MixpanelBootstrapProps = {
  locale: string
}

export const MixpanelBootstrap = ({ locale }: MixpanelBootstrapProps) => {
  const pathname = usePathname()
  const { authLoaded, isAuthenticated } = useUser()
  const lastTrackedPathRef = useRef<string | null>(null)

  useEffect(() => {
    void ensureMixpanel()
  }, [])

  useEffect(() => {
    if (!authLoaded) {
      return
    }

    const nextPathKey = `${locale}:${pathname}`
    if (lastTrackedPathRef.current === nextPathKey) {
      return
    }

    lastTrackedPathRef.current = nextPathKey
    void trackPageView({
      eventName: 'PageView',
      pathname,
      locale,
      isGuest: !isAuthenticated,
      device: getDeviceType(),
    })
  }, [authLoaded, isAuthenticated, locale, pathname])

  return null
}
