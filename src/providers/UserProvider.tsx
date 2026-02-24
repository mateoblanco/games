import { createContext, useContext } from 'react';

type UserContextType = {
    name: string;
    email: string;
    joinedDateISOString: string;
    // xpAmount: number;
    country: string;
    countryName: string;
    streak: number;
    ranking: {
        country: number;
        worldwide: number;
    }
    medals: {
        star: number;
        gold: number;
        silver: number;
        bronze: number;
    };
    crosswordStats: {
        daily: number;
        themed: number;
    };
    triviaStats: {
        daily: number;
        themed: number;
    };
};

const UserContext = createContext<UserContextType>({} as UserContextType);

export const UserProvider = ({ children }: { children: React.ReactNode }) => {

    return (
        <UserContext.Provider
            value={{

                name: "Mateo Blanco",
                email: "mateoblanco34@gmail.com",
                joinedDateISOString: new Date("2026-02-17").toISOString(),
                // xpAmount: 0,
                country: "UY",
                countryName: "Uruguay",
                streak: 0,
                ranking: {
                    country: 0,
                    worldwide: 0,
                },
                medals: {
                    star: 0,
                    gold: 0,
                    silver: 0,
                    bronze: 0,
                },
                crosswordStats: {
                    daily: 0,
                    themed: 0,
                },
                triviaStats: {
                    daily: 0,
                    themed: 0,
                },
            }}
        >
            {children}
        </UserContext.Provider>
    );
};

export const useUser = () => useContext(UserContext); 
