'use client'

import { useUser as useClerkUser } from '@clerk/nextjs';
import * as Sentry from '@sentry/nextjs';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSetAtom } from 'jotai';
import { MOCK_USER_STATS, type UserStats } from '@/lib/auth/mockUser';
import { parseApiErrorResponse } from '@/lib/api-errors';
import type { GuestThemedTrialSnapshot, UserProfileSnapshot } from '@/lib/user-profile';
import { crosswordDailyAtom } from '@/store/atoms/crosswordAtom';
import { miniCrosswordDailyAtom } from '@/store/atoms/miniCrosswordAtom';
import { triviaDailyAtom } from '@/store/atoms/triviaAtom';
import { createDailyPlayKey, toUtcDateKey } from '@/store/atoms/commonCrosswordTypes';
import { identifyUser, resetUser } from '@/utils/mixpanel/mixpanel';

export type UserContextType = UserStats & {
    id: string;
    name: string;
    email: string;
    isAdmin: boolean;
    authLoaded: boolean;
    isAuthenticated: boolean;
    joinedDateISOString: string;
    refreshStats: () => Promise<void>;
    dailyStatusLoaded: boolean;
    guestThemedTrial: GuestThemedTrialSnapshot;
};

const ANONYMOUS_USER: UserContextType = {
    id: "",
    name: "Guest",
    email: "",
    isAdmin: false,
    authLoaded: false,
    isAuthenticated: false,
    joinedDateISOString: new Date().toISOString(),
    refreshStats: async () => { },
    dailyStatusLoaded: true,
    guestThemedTrial: {
        available: true,
        status: "available",
        usedGameType: null,
    },
    ...MOCK_USER_STATS,
};

const UserContext = createContext<UserContextType>(ANONYMOUS_USER);

type BackendDailyStatus = {
    triviaPlayed: boolean;
    triviaPlayedByDate?: Record<string, boolean>;
    triviaAvailable: boolean;
    triviaAvailableByDate?: Record<string, boolean>;
    crosswordPlayed: boolean;
    crosswordAvailable: boolean;
    crosswordAvailableByDate?: Record<string, boolean>;
    miniPlayed: boolean;
    miniAvailable: boolean;
    miniPlayedByDate?: Record<string, boolean>;
    miniAvailableByDate?: Record<string, boolean>;
    locale: string;
    dailyDate: string;
    crosswordPlayedByDate?: Record<string, boolean>;
    guestThemedTrial?: GuestThemedTrialSnapshot;
};

type UserProviderProps = {
    children: React.ReactNode;
    locale: string;
    initialProfile?: UserProfileSnapshot | null;
    initialProfileClerkUserId?: string | null;
};

const getUserIdentity = (user: ReturnType<typeof useClerkUser>['user']) => {
    if (!user) {
        return null;
    }

    const name = user.fullName?.trim()
        || [user.firstName, user.lastName].filter(Boolean).join(" ").trim()
        || user.primaryEmailAddress?.emailAddress
        || "";
    const email = user.primaryEmailAddress?.emailAddress ?? "";

    return {
        id: user.id,
        name,
        email,
    };
};

export const UserProvider = ({
    children,
    locale,
    initialProfile = null,
    initialProfileClerkUserId = null,
}: UserProviderProps) => {
    const { user, isLoaded } = useClerkUser();
    const [backendProfile, setBackendProfile] = useState<UserProfileSnapshot | null>(initialProfile);
    const [dailyStatusLoaded, setDailyStatusLoaded] = useState<boolean>(false);
    const [guestThemedTrial, setGuestThemedTrial] = useState<GuestThemedTrialSnapshot>(ANONYMOUS_USER.guestThemedTrial);
    const setTriviaDailyData = useSetAtom(triviaDailyAtom);
    const setCrosswordDailyData = useSetAtom(crosswordDailyAtom);
    const setMiniCrosswordDailyData = useSetAtom(miniCrosswordDailyAtom);
    const userId = user?.id ?? null;
    const initialProfileRef = useRef<UserProfileSnapshot | null>(initialProfile);
    const initialProfileClerkUserIdRef = useRef<string | null>(initialProfileClerkUserId);

    const hydrateDailyAlreadyPlayed = useCallback((status: BackendDailyStatus | null, activeLocale: string) => {
        setTriviaDailyData((prev) => {
            const statusLocale = status?.locale ?? activeLocale;
            const playedByDate = status?.triviaPlayedByDate ?? (
                status?.dailyDate
                    ? { [status.dailyDate]: status.triviaPlayed }
                    : {}
            );
            const mappedEntries = Object.entries(playedByDate).map(([dateKey, played]) => [
                createDailyPlayKey(statusLocale, dateKey),
                played,
            ] as const);
            const mergedByDateLocale = {
                ...prev.dailyPlayedByDateLocale,
                ...Object.fromEntries(mappedEntries),
            };
            const todayDateKey = toUtcDateKey(new Date());
            const todayPlayKey = createDailyPlayKey(activeLocale, todayDateKey);

            return {
                ...prev,
                selectedDailyDate: prev.selectedDailyDate ?? todayDateKey,
                dailyPlayedByDateLocale: mergedByDateLocale,
                dailyAlreadyPlayed: mergedByDateLocale[todayPlayKey] ?? false,
                dailyAvailability: !status
                    ? prev.dailyAvailability
                    : ((status.triviaAvailableByDate?.[todayDateKey] ?? status.triviaAvailable)
                        ? "available"
                        : "unavailable"),
            };
        });
        setCrosswordDailyData((prev) => {
            const statusLocale = status?.locale ?? activeLocale;
            const playedByDate = status?.crosswordPlayedByDate ?? (
                status?.dailyDate
                    ? { [status.dailyDate]: status.crosswordPlayed }
                    : {}
            );
            const mappedEntries = Object.entries(playedByDate).map(([dateKey, played]) => [
                createDailyPlayKey(statusLocale, dateKey),
                played,
            ] as const);
            const mergedByDateLocale = {
                ...prev.dailyPlayedByDateLocale,
                ...Object.fromEntries(mappedEntries),
            };
            const todayDateKey = toUtcDateKey(new Date());
            const todayPlayKey = createDailyPlayKey(activeLocale, todayDateKey);

            return {
                ...prev,
                selectedDailyDate: prev.selectedDailyDate ?? todayDateKey,
                dailyPlayedByDateLocale: mergedByDateLocale,
                dailyAlreadyPlayed: mergedByDateLocale[todayPlayKey] ?? false,
                dailyAvailability: !status
                    ? prev.dailyAvailability
                    : ((status.crosswordAvailableByDate?.[todayDateKey] ?? status.crosswordAvailable)
                        ? "available"
                        : "unavailable"),
            };
        });
        setMiniCrosswordDailyData((prev) => {
            const statusLocale = status?.locale ?? activeLocale;
            const playedByDate = status?.miniPlayedByDate ?? (
                status?.dailyDate
                    ? { [status.dailyDate]: status.miniPlayed }
                    : {}
            );
            const mappedEntries = Object.entries(playedByDate).map(([dateKey, played]) => [
                createDailyPlayKey(statusLocale, dateKey),
                played,
            ] as const);
            const mergedByDateLocale = {
                ...prev.dailyPlayedByDateLocale,
                ...Object.fromEntries(mappedEntries),
            };
            const todayDateKey = toUtcDateKey(new Date());
            const todayPlayKey = createDailyPlayKey(activeLocale, todayDateKey);

            return {
                ...prev,
                selectedDailyDate: prev.selectedDailyDate ?? todayDateKey,
                dailyPlayedByDateLocale: mergedByDateLocale,
                dailyAlreadyPlayed: mergedByDateLocale[todayPlayKey] ?? false,
                dailyAvailability: !status
                    ? prev.dailyAvailability
                    : ((status.miniAvailableByDate?.[todayDateKey] ?? status.miniAvailable)
                        ? "available"
                        : "unavailable"),
            };
        });
    }, [setCrosswordDailyData, setMiniCrosswordDailyData, setTriviaDailyData]);

    const getRecentDailyDateKeys = useCallback((count: number): string[] => {
        const keys: string[] = [];
        const today = new Date();

        for (let index = 0; index < count; index += 1) {
            const nextDate = new Date(today);
            nextDate.setUTCDate(today.getUTCDate() - index);
            keys.push(toUtcDateKey(nextDate));
        }

        return keys;
    }, []);

    const fetchUserProfile = useCallback(async () => {
        if (!userId) {
            return null;
        }

        try {
            const response = await fetch('/api/user_profile', {
                method: 'GET',
                credentials: 'include',
            });

            if (!response.ok) {
                const apiError = await parseApiErrorResponse(response);
                console.error('User profile request failed', apiError);
                return null;
            }

            const payload = (await response.json()) as Partial<UserProfileSnapshot>;
            if (!payload.stats || !payload.planTier || !payload.themedGenerationLimits) {
                return null;
            }

            return {
                stats: payload.stats,
                isAdmin: payload.isAdmin === true,
                planTier: payload.planTier,
                themedGenerationLimits: payload.themedGenerationLimits,
            } satisfies UserProfileSnapshot;
        } catch {
            return null;
        }
    }, [userId]);

    const fetchDailyStatus = useCallback(async (): Promise<BackendDailyStatus | null> => {
        try {
            const datesQuery = encodeURIComponent(getRecentDailyDateKeys(4).join(","));
            const response = await fetch(`/api/daily_status?locale=${encodeURIComponent(locale)}&dates=${datesQuery}`, {
                method: 'GET',
                credentials: 'include',
            });

            if (!response.ok) {
                const apiError = await parseApiErrorResponse(response);
                console.error('Daily status request failed', apiError);
                return null;
            }

            const payload = (await response.json()) as { dailyStatus?: BackendDailyStatus };
            return payload.dailyStatus ?? null;
        } catch {
            return null;
        }
    }, [getRecentDailyDateKeys, locale]);

    const refreshStats = useCallback(async () => {
        if (!userId) {
            const nextDailyStatus = await fetchDailyStatus();
            setGuestThemedTrial(nextDailyStatus?.guestThemedTrial ?? ANONYMOUS_USER.guestThemedTrial);
            hydrateDailyAlreadyPlayed(nextDailyStatus, locale);
            setDailyStatusLoaded(true);
            return;
        }

        const nextProfile = await fetchUserProfile();
        setBackendProfile(nextProfile);
    }, [fetchDailyStatus, fetchUserProfile, hydrateDailyAlreadyPlayed, locale, userId]);

    useEffect(() => {
        if (!isLoaded) {
            return;
        }

        let cancelled = false;

        void (async () => {
            setDailyStatusLoaded(false);

            if (!userId) {
                const nextDailyStatus = await fetchDailyStatus();
                if (!cancelled) {
                    setBackendProfile(null);
                    setGuestThemedTrial(nextDailyStatus?.guestThemedTrial ?? ANONYMOUS_USER.guestThemedTrial);
                    initialProfileRef.current = null;
                    initialProfileClerkUserIdRef.current = null;
                    hydrateDailyAlreadyPlayed(nextDailyStatus, locale);
                    setDailyStatusLoaded(true);
                }
                return;
            }

            const canUseInitialProfile = (
                initialProfileRef.current !== null
                && initialProfileClerkUserIdRef.current === userId
            );

            const [nextProfile, nextDailyStatus] = await Promise.all([
                canUseInitialProfile
                    ? Promise.resolve(initialProfileRef.current)
                    : fetchUserProfile(),
                fetchDailyStatus(),
            ]);

            if (cancelled) return;
            setBackendProfile(nextProfile);
            setGuestThemedTrial(ANONYMOUS_USER.guestThemedTrial);
            initialProfileRef.current = null;
            initialProfileClerkUserIdRef.current = null;
            hydrateDailyAlreadyPlayed(nextDailyStatus, locale);
            setDailyStatusLoaded(true);
        })();

        return () => {
            cancelled = true;
        };
    }, [fetchDailyStatus, fetchUserProfile, hydrateDailyAlreadyPlayed, isLoaded, locale, userId]);

    useEffect(() => {
        if (!isLoaded) {
            return;
        }

        const identity = getUserIdentity(user);
        const sentryUser: Sentry.User | null = identity
            ? {
                id: identity.id,
                username: identity.name || undefined,
                email: identity.email || undefined,
            }
            : null;

        Sentry.setUser(sentryUser);

        if (identity) {
            void identifyUser(identity);
            return;
        }

        void resetUser();
    }, [isLoaded, user]);

    const value = useMemo<UserContextType>(() => {
        const identity = getUserIdentity(user);

        if (!identity) {
            return {
                ...ANONYMOUS_USER,
                authLoaded: isLoaded,
                refreshStats,
                dailyStatusLoaded,
                guestThemedTrial,
            };
        }

        return {
            ...MOCK_USER_STATS,
            streak: backendProfile?.stats.streakCurrent ?? MOCK_USER_STATS.streak,
            medals: {
                star: backendProfile?.stats.medalStar ?? MOCK_USER_STATS.medals.star,
                gold: backendProfile?.stats.medalGold ?? MOCK_USER_STATS.medals.gold,
                silver: backendProfile?.stats.medalSilver ?? MOCK_USER_STATS.medals.silver,
                bronze: backendProfile?.stats.medalBronze ?? MOCK_USER_STATS.medals.bronze,
            },
            crosswordStats: {
                daily: backendProfile?.stats.crosswordDailyCount ?? MOCK_USER_STATS.crosswordStats.daily,
                themed: backendProfile?.stats.crosswordThemedCount ?? MOCK_USER_STATS.crosswordStats.themed,
            },
            miniCrosswordStats: {
                daily: backendProfile?.stats.miniCrosswordDailyCount ?? MOCK_USER_STATS.miniCrosswordStats.daily,
            },
            triviaStats: {
                daily: backendProfile?.stats.triviaDailyCount ?? MOCK_USER_STATS.triviaStats.daily,
                themed: backendProfile?.stats.triviaThemedCount ?? MOCK_USER_STATS.triviaStats.themed,
            },
            planTier: backendProfile?.planTier ?? MOCK_USER_STATS.planTier,
            themedGenerationLimits: backendProfile?.themedGenerationLimits ?? MOCK_USER_STATS.themedGenerationLimits,
            id: identity.id,
            name: identity.name,
            email: identity.email,
            isAdmin: backendProfile?.isAdmin ?? false,
            authLoaded: isLoaded,
            isAuthenticated: true,
            joinedDateISOString: user?.createdAt
                ? new Date(user.createdAt).toISOString()
                : ANONYMOUS_USER.joinedDateISOString,
            refreshStats,
            dailyStatusLoaded,
            guestThemedTrial: ANONYMOUS_USER.guestThemedTrial,
        };
    }, [backendProfile, dailyStatusLoaded, guestThemedTrial, isLoaded, refreshStats, user]);

    return (
        <UserContext.Provider value={value}>
            {children}
        </UserContext.Provider>
    );
};

export const useUser = () => useContext(UserContext);
