import { createContext, useContext } from 'react';
import { MOCK_USER, type UserProfile } from '@/lib/auth/mockUser';

const UserContext = createContext<UserProfile>({} as UserProfile);

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
    return (
        <UserContext.Provider value={MOCK_USER}>
            {children}
        </UserContext.Provider>
    );
};

export const useUser = () => useContext(UserContext); 
