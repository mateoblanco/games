export type UserProfile = {
  id: string;
  name: string;
  email: string;
  joinedDateISOString: string;
  country: string;
  countryName: string;
  streak: number;
  ranking: {
    country: number;
    worldwide: number;
  };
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

export const MOCK_USER: UserProfile = {
  id: "1234567890",
  name: "Mateo Blanco",
  email: "mateoblanco34@gmail.com",
  joinedDateISOString: new Date("2026-02-17").toISOString(),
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
};
