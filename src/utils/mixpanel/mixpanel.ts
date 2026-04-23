/* eslint-disable no-console */
import * as Sentry from "@sentry/react"
import { EventData } from "./events"
import { EnvHelper } from "../EnvHelper"

export const initMixpanelIfNeeded = (() => {
    let mp: Promise<(import("mixpanel-browser").OverridedMixpanel)> | undefined = undefined
    return async () => {
        if (!mp) {
            mp = (async () => {
                try {
                    const mixpanel = (await import("mixpanel-browser")).default
                    if (EnvHelper.public.mixpanelToken) {
                        mixpanel.init(EnvHelper.public.mixpanelToken, {
                            autocapture: true,
                            record_sessions_percent: 100,
                        })
                        mixpanel.identify()
                        mixpanel.people.increment("pageload")
                    } else {
                        console.warn("MixPanel token not provided. MixPanel tracking is disabled.")
                    }
                    return mixpanel
                } catch (e) {
                    console.error("MixPanel failed to initialize", e)
                    throw new Error("MixPanel failed to initialize")
                }
            })()
        }
        return await mp
    }
})()

export const trackEvent = async (eventData: EventData) => {
    try {
        const mp = await initMixpanelIfNeeded()

       
        if (EnvHelper.public.mixpanelToken) {
            mp.track(eventData.eventName, eventData)
        } else {
            console.warn(`Mixpanel event: ${eventData.eventName}`, eventData)
        }

    } catch (e) {
        console.error("MixPanel failed to track the event", eventData)
        Sentry.captureException(e)
    }
}

type UserInfo = {
    id: string,
    name?: string,
    email?: string,
}

export const addUserInfo = async (info: UserInfo) => {
    if (EnvHelper.public.mixpanelToken) {
        try {
            const mp = await initMixpanelIfNeeded()
            mp.identify(info.id)
            mp.people.set({
                $id: info.id,
                $name: info.name,
                $email: info.email,
            })
            mp.register({
                $id: info.id,
                $name: info.name,
                $email: info.email,
            })

        } catch (e) {
            console.error("MixPanel failed to add user info", e)
            Sentry.captureException(e)
        }
    }
}


export const resetUserInfo = async () => {
    if (EnvHelper.public.mixpanelToken) {
        try {
            const mp = await initMixpanelIfNeeded()

            mp.reset()

        } catch (e) {
            console.error("MixPanel failed to reset user info", e)
            Sentry.captureException(e)
        }
    }
}
