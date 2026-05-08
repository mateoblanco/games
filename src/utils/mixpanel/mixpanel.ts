import * as Sentry from "@sentry/react"

import { EnvHelper } from "../EnvHelper"
import type { EventData, MixpanelDevice, PageViewEventData } from "./events"

type MixpanelClient = import("mixpanel-browser").OverridedMixpanel

let mixpanelPromise: Promise<MixpanelClient | null> | undefined
let hasWarnedTrackingDisabled = false

const warnTrackingDisabled = (message: string, payload?: unknown) => {
    if (EnvHelper.runtime.isProduction || hasWarnedTrackingDisabled) {
        return
    }

    hasWarnedTrackingDisabled = true
    if (payload === undefined) {
        console.warn(message)
        return
    }

    console.warn(message, payload)
}

export const getDeviceType = (): MixpanelDevice => {
    if (typeof window === "undefined") {
        return "Desktop"
    }

    const width = window.innerWidth
    if (width < 768) {
        return "Mobile"
    }
    if (width < 1024) {
        return "Tablet"
    }

    return "Desktop"
}

export const ensureMixpanel = async (): Promise<MixpanelClient | null> => {
    if (!EnvHelper.public.mixpanelToken) {
        warnTrackingDisabled("MixPanel token not provided. MixPanel tracking is disabled.")
        return null
    }

    if (!mixpanelPromise) {
        mixpanelPromise = (async () => {
            try {
                const mixpanel = (await import("mixpanel-browser")).default

                mixpanel.init(EnvHelper.public.mixpanelToken, {
                    autocapture: false,
                    record_sessions_percent: 100,
                })

                return mixpanel
            } catch (error) {
                console.error("MixPanel failed to initialize", error)
                Sentry.captureException(error)
                return null
            }
        })()
    }

    return mixpanelPromise
}

const trackMixpanelEvent = async (eventName: string, payload: EventData | PageViewEventData) => {
    const mixpanel = await ensureMixpanel()

    if (!mixpanel) {
        warnTrackingDisabled(`Mixpanel event: ${eventName}`, payload)
        return
    }

    mixpanel.track(eventName, payload)
}

export const trackEvent = async (eventData: EventData) => {
    try {
        await trackMixpanelEvent(eventData.eventName, eventData)
    } catch (error) {
        console.error("MixPanel failed to track the event", eventData)
        Sentry.captureException(error)
    }
}

export const trackPageView = async (eventData: PageViewEventData) => {
    try {
        await trackMixpanelEvent(eventData.eventName, eventData)
    } catch (error) {
        console.error("MixPanel failed to track page view", eventData)
        Sentry.captureException(error)
    }
}

type UserInfo = {
    id: string,
    name?: string,
    email?: string,
}

export const identifyUser = async (info: UserInfo) => {
    try {
        const mixpanel = await ensureMixpanel()
        if (!mixpanel) {
            return
        }

        mixpanel.identify(info.id)
        mixpanel.people.set({
            $id: info.id,
            $name: info.name,
            $email: info.email,
        })
        mixpanel.register({
            $id: info.id,
            $name: info.name,
            $email: info.email,
        })
    } catch (error) {
        console.error("MixPanel failed to add user info", error)
        Sentry.captureException(error)
    }
}

export const resetUser = async () => {
    try {
        const mixpanel = await ensureMixpanel()
        if (!mixpanel) {
            return
        }

        mixpanel.reset()
    } catch (error) {
        console.error("MixPanel failed to reset user info", error)
        Sentry.captureException(error)
    }
}
