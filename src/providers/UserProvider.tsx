'use client'

import { useUser as useClerkUser } from '@clerk/nextjs';
import { createContext, useContext, useMemo } from 'react';
import { MOCK_USER_STATS, type UserStats } from '@/lib/auth/mockUser';

export type UserContextType = UserStats & {
    id: string;
    name: string;
    email: string;
    joinedDateISOString: string;
};

const ANONYMOUS_USER: UserContextType = {
    id: "",
    name: "Guest",
    email: "",
    joinedDateISOString: new Date().toISOString(),
    ...MOCK_USER_STATS,
};

const UserContext = createContext<UserContextType>(ANONYMOUS_USER);

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
    const { user } = useClerkUser();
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
            id: user.id,
            name: fullName,
            email: user.primaryEmailAddress?.emailAddress ?? "",
            joinedDateISOString: user.createdAt
                ? new Date(user.createdAt).toISOString()
                : ANONYMOUS_USER.joinedDateISOString,
        };
    }, [user]);

    return (
        <UserContext.Provider value={value}>
            {children}
        </UserContext.Provider>
    );
};

export const useUser = () => useContext(UserContext);
