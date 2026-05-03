export type PublicGameConfig = {
    timer:
    | {
      active: boolean;
      mode: "countdown";
      seconds: number;
    }
    | {
      active: boolean;
      mode: "stopwatch";
    };
    powerUps: Array<{
      type: "letter" | "word" | "bomb" | "repeat" | "skip";
      active: boolean;
      uses: number;
    }>;
    checkMode?: "auto" | "manual" | null;
  };

  export type LeaderboardEntry = {
    id: string;
    playerDisplayName: string;
    isGuest: boolean;
    medal: "star" | "gold" | "silver" | "bronze" | null;
    resultLabel: string | null;
    powerUpsUsedCount: number;
    durationSec: number | null;
    status: "FINISHED" | "GAVE_UP";
    endedAt: string | null;
  };