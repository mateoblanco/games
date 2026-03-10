'use client'

import { useUser as useClerkUser } from '@clerk/nextjs';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSetAtom } from 'jotai';
import { MOCK_USER_STATS, type UserStats } from '@/lib/auth/mockUser';
import { crosswordDailyAtom } from '@/store/atoms/crosswordAtom';
import { miniCrosswordDailyAtom } from '@/store/atoms/miniCrosswordAtom';
import { triviaDailyAtom } from '@/store/atoms/triviaAtom';

export type UserContextType = UserStats & {
    id: string;
    name: string;
    email: string;
    joinedDateISOString: string;
    refreshStats: () => Promise<void>;
    dailyStatusLoaded: boolean;
};

const ANONYMOUS_USER: UserContextType = {
    id: "",
    name: "Guest",
    email: "",
    joinedDateISOString: new Date().toISOString(),
    refreshStats: async () => { },
    dailyStatusLoaded: true,
    ...MOCK_USER_STATS,
};

const UserContext = createContext<UserContextType>(ANONYMOUS_USER);

type BackendStats = {
    streakCurrent: number;
    streakBest: number;
    medalStar: number;
    medalGold: number;
    medalSilver: number;
    medalBronze: number;
    crosswordDailyCount: number;
    miniCrosswordDailyCount: number;
    crosswordThemedCount: number;
    triviaDailyCount: number;
    triviaThemedCount: number;
};

type BackendDailyStatus = {
    triviaPlayed: boolean;
    crosswordPlayed: boolean;
    miniPlayed: boolean;
};

export const UserProvider = ({ children, locale }: { children: React.ReactNode; locale: string }) => {
    const { user } = useClerkUser();
    const [backendStats, setBackendStats] = useState<BackendStats | null>(null);
    const [dailyStatusLoaded, setDailyStatusLoaded] = useState<boolean>(false);
    const setTriviaDailyData = useSetAtom(triviaDailyAtom);
    const setCrosswordDailyData = useSetAtom(crosswordDailyAtom);
    const setMiniCrosswordDailyData = useSetAtom(miniCrosswordDailyAtom);
    const userId = user?.id ?? null;

    const hydrateDailyAlreadyPlayed = useCallback((status: BackendDailyStatus | null) => {
        setTriviaDailyData((prev) => ({
            ...prev,
            dailyAlreadyPlayed: status?.triviaPlayed ?? false,
        }));
        setCrosswordDailyData((prev) => ({
            ...prev,
            dailyAlreadyPlayed: status?.crosswordPlayed ?? false,
        }));
        setMiniCrosswordDailyData((prev) => ({
            ...prev,
            dailyAlreadyPlayed: status?.miniPlayed ?? false,
        }));
    }, [setCrosswordDailyData, setMiniCrosswordDailyData, setTriviaDailyData]);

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
                return null;
            }

            const payload = (await response.json()) as { stats?: BackendStats };
            return payload.stats ?? null;
        } catch {
            return null;
        }
    }, [userId]);

    const fetchDailyStatus = useCallback(async (): Promise<BackendDailyStatus | null> => {
        if (!userId) {
            return null;
        }

        try {
            const response = await fetch(`/api/daily_status?locale=${encodeURIComponent(locale)}`, {
                method: 'GET',
                credentials: 'include',
            });

            if (!response.ok) {
                return null;
            }

            const payload = (await response.json()) as { dailyStatus?: BackendDailyStatus };
            return payload.dailyStatus ?? null;
        } catch {
            return null;
        }
    }, [locale, userId]);

    const refreshStats = useCallback(async () => {
        const nextStats = await fetchUserProfile();
        setBackendStats(nextStats);
    }, [fetchUserProfile]);

    useEffect(() => {
        let cancelled = false;

        void (async () => {
            if (!userId) {
                if (!cancelled) {
                    setBackendStats(null);
                    hydrateDailyAlreadyPlayed(null);
                    setDailyStatusLoaded(true);
                }
                return;
            }

            setDailyStatusLoaded(false);
            const [nextStats, nextDailyStatus] = await Promise.all([
                fetchUserProfile(),
                fetchDailyStatus(),
            ]);

            if (cancelled) return;
            setBackendStats(nextStats);
            hydrateDailyAlreadyPlayed(nextDailyStatus);
            setDailyStatusLoaded(true);
        })();

        return () => {
            cancelled = true;
        };
    }, [fetchDailyStatus, fetchUserProfile, hydrateDailyAlreadyPlayed, userId]);

    const value = useMemo<UserContextType>(() => {
        if (!user) {
            return ANONYMOUS_USER;
        }

        const fullName = user.fullName?.trim()
            || [user.firstName, user.lastName].filter(Boolean).join(" ").trim()
            || user.primaryEmailAddress?.emailAddress
            || "";

        return {
            ...MOCK_USER_STATS,
            streak: backendStats?.streakCurrent ?? MOCK_USER_STATS.streak,
            medals: {
                star: backendStats?.medalStar ?? MOCK_USER_STATS.medals.star,
                gold: backendStats?.medalGold ?? MOCK_USER_STATS.medals.gold,
                silver: backendStats?.medalSilver ?? MOCK_USER_STATS.medals.silver,
                bronze: backendStats?.medalBronze ?? MOCK_USER_STATS.medals.bronze,
            },
            crosswordStats: {
                daily: backendStats?.crosswordDailyCount ?? MOCK_USER_STATS.crosswordStats.daily,
                themed: backendStats?.crosswordThemedCount ?? MOCK_USER_STATS.crosswordStats.themed,
            },
            triviaStats: {
                daily: backendStats?.triviaDailyCount ?? MOCK_USER_STATS.triviaStats.daily,
                themed: backendStats?.triviaThemedCount ?? MOCK_USER_STATS.triviaStats.themed,
            },
            id: user.id,
            name: fullName,
            email: user.primaryEmailAddress?.emailAddress ?? "",
            joinedDateISOString: user.createdAt
                ? new Date(user.createdAt).toISOString()
                : ANONYMOUS_USER.joinedDateISOString,
            refreshStats,
            dailyStatusLoaded,
        };
    }, [backendStats, dailyStatusLoaded, refreshStats, user]);

    return (
        <UserContext.Provider value={value}>
            {children}
        </UserContext.Provider>
    );
};

export const useUser = () => useContext(UserContext);
