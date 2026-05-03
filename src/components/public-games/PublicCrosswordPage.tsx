'use client';

import { useMutation, useQuery } from "@tanstack/react-query";
import { useAtom, useSetAtom } from "jotai";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import Spinner from "@/components/base/Spinner/Spinner";
import Crossword from "@/components/Crossword/Crossword";
import { CrosswordGameProvider } from "@/components/Crossword/CrosswordGameProvider";
import { CrosswordModeProvider } from "@/components/Crossword/CrosswordModeProvider";
import PublicGameLanding from "@/components/public-games/PublicGameLanding";
import { useAddErrorToast } from "@/hooks/GameQueries/useAddErrorToast";
import { useOrpc } from "@/providers/OrpcProvider";
import { useUser } from "@/providers/UserProvider";
import { GameType, TimerMode, type PowerUp } from "@/store/atoms/common";
import { crosswordPublicAtom } from "@/store/atoms/crosswordAtom";
import { CrosswordFinishedGame } from "@/store/atoms/commonCrossword";
import { useSetEmptyData } from "@/store/atoms/setters";
import { uiAtom } from "@/store/atoms/uiAtom";
import styles from "./PublicPage.module.scss";
import { useDeviceType } from "@/hooks/useDeviceType";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

type Props = {
  locale: string;
  publicGameId: string;
};

const syncCrosswordPowerUps = (
  powerUps: PowerUp[],
  powerUpsState: {
    letter: { enabled: boolean; remaining: number };
    word: { enabled: boolean; remaining: number };
  }
) => {
  return powerUps.map((powerUp) => {
    if (powerUp.type === "letter") {
      return {
        ...powerUp,
        active: powerUpsState.letter.enabled,
        uses: powerUpsState.letter.remaining,
      };
    }

    if (powerUp.type === "word") {
      return {
        ...powerUp,
        active: powerUpsState.word.enabled,
        uses: powerUpsState.word.remaining,
      };
    }

    return powerUp;
  });
};

const PublicCrosswordPage = ({ locale, publicGameId }: Props) => {
  const { client } = useOrpc();
  const user = useUser();
  const t = useTranslations("Games.Public");
  const addErrorToast = useAddErrorToast();
  const [publicCrosswordData, setPublicCrosswordData] = useAtom(crosswordPublicAtom);
  const setEmptyData = useSetEmptyData();
  const setUiData = useSetAtom(uiAtom);
  const [guestName, setGuestName] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);

  const { isMobile, isTablet } = useDeviceType();


  useEffect(() => {
    trackEvent({
      eventName: "AccessEvent",
      page: "PublicCrosswordHome",
      isGuest: !user.isAuthenticated,
      device: isMobile ? "Mobile" : isTablet ? "Tablet" : "Desktop",
    })
  }, [])

  useEffect(() => {
    setEmptyData("crossword-public");
    setUiData((prev) => ({
      ...prev,
      gameActive: GameType.CROSSWORD,
      isPublicGame: true,
      isPlaying: false,
    }));

    return () => {
      setUiData((prev) => ({
        ...prev,
        isPublicGame: false,
        isPlaying: false,
      }));
    };
  }, [publicGameId, setEmptyData, setUiData]);

  const handleStartGameChange = useCallback((start: boolean) => {
    setIsPlaying(start);
    setUiData((prev) => ({
      ...prev,
      gameActive: GameType.CROSSWORD,
      isPublicGame: true,
      isPlaying: start,
    }));
  }, [setUiData]);

  const {
    data: detail,
    isLoading: detailIsLoading,
    refetch: refetchDetail,
    error: detailError,
  } = useQuery({
    queryKey: ["publicCrosswordDetail", publicGameId, locale],
    queryFn: () => client.publicGameDetail({
      publicGameId,
      gameType: "CROSSWORD",
      locale,
    }),
  });

  const hydrateCrosswordState = useCallback((snapshot: Awaited<ReturnType<typeof client.crosswordSessionState>>) => {
    if (!detail) {
      return;
    }

    setPublicCrosswordData((prev) => ({
      ...prev,
      topic: detail.topic,
      difficulty: detail.difficulty,
      language: detail.locale,
      localEvents: [],
      finishedGame: snapshot.solutionGrid
        ? CrosswordFinishedGame.GIVE_UP
        : (snapshot.allSolved ? CrosswordFinishedGame.WON : null),
      gameTime: { minutes: 0, seconds: 0 },
      gameConfig: {
        ...prev.gameConfig,
        timer: snapshot.timer.mode === "stopwatch"
          ? {
              active: snapshot.timer.active,
              mode: TimerMode.STOPWATCH,
            }
          : prev.gameConfig.timer,
        checkMode: detail.config.checkMode ?? prev.gameConfig.checkMode,
        powerUps: syncCrosswordPowerUps(detail.config.powerUps, snapshot.powerUpsState),
      },
      game: {
        ...prev.game,
        sessionId: snapshot.sessionId,
        grid: snapshot.gridMask,
        solutionGrid: snapshot.solutionGrid,
        annotations: snapshot.solutionGrid && snapshot.annotationsWithAnswer
          ? snapshot.annotationsWithAnswer
          : snapshot.annotations,
        puzzleDensity: null,
        userInput: snapshot.userInput,
        solvedWordKeys: snapshot.solvedWordKeys,
        lockedCellKeys: snapshot.lockedCellKeys,
        pendingCellKeys: [],
        pendingWordKeys: [],
        powerUpLetterCells: snapshot.powerUpLetterCells,
        powerUpWordIndexes: snapshot.powerUpWordIndexes,
        scoreSnapshot: snapshot.scoreSnapshot,
        activeCell: null,
        activeWord: null,
        manualCheckActive: false,
        clickFromClues: false,
      },
    }));
  }, [client, detail, setPublicCrosswordData]);

  const { mutateAsync: startAsync, isPending: isStarting } = useMutation({
    mutationFn: async () => client.publicCrosswordStart({
      publicGameId,
      locale,
      playerDisplayName: user.isAuthenticated ? user.name : guestName.trim(),
    }),
    onError: () => {
      void refetchDetail();
      addErrorToast();
    },
  });

  const handlePlay = useCallback(async () => {
    if (!detail || detail.attemptStatus === "completed") {
      return;
    }

    if (detail.attemptStatus === "in_progress") {
      if (!detail.runtimeSessionId) {
        void refetchDetail();
        return;
      }

      try {
        const snapshot = await client.crosswordSessionState({
          sessionId: detail.runtimeSessionId,
        });
        hydrateCrosswordState(snapshot);
        handleStartGameChange(true);
      } catch {
        void refetchDetail();
        addErrorToast();
      }
      return;
    }

    if (!user.isAuthenticated && guestName.trim().length === 0) {
      return;
    }

    const response = await startAsync();
    const publicConfig = detail.config;
    setPublicCrosswordData((prev) => ({
      ...prev,
      topic: detail.topic,
      difficulty: detail.difficulty,
      language: detail.locale,
      localEvents: [],
      finishedGame: null,
      gameTime: { minutes: 0, seconds: 0 },
      gameConfig: {
        ...prev.gameConfig,
        timer: response.timer.mode === "stopwatch"
          ? {
              active: response.timer.active,
              mode: TimerMode.STOPWATCH,
            }
          : prev.gameConfig.timer,
        checkMode: publicConfig.checkMode ?? prev.gameConfig.checkMode,
        powerUps: syncCrosswordPowerUps(publicConfig.powerUps, response.powerUpsState),
      },
      game: {
        ...prev.game,
        sessionId: response.sessionId,
        grid: response.gridMask,
        solutionGrid: null,
        annotations: response.annotations,
        puzzleDensity: response.puzzleDensity ?? null,
        userInput: [],
        solvedWordKeys: [],
        lockedCellKeys: [],
        pendingCellKeys: [],
        pendingWordKeys: [],
        powerUpLetterCells: [],
        powerUpWordIndexes: [],
        scoreSnapshot: {
          correctWords: 0,
          totalWords: response.annotations.length,
          points: 0,
          result: `0/${response.annotations.length}`,
          medal: null,
          powerUpsUsed: 0,
        },
        activeCell: null,
        activeWord: null,
        manualCheckActive: false,
        clickFromClues: false,
      },
    }));

    handleStartGameChange(true);
  }, [addErrorToast, client, detail, guestName, handleStartGameChange, hydrateCrosswordState, refetchDetail, setPublicCrosswordData, startAsync, user.isAuthenticated]);

  useEffect(() => {
    if (!publicCrosswordData.finishedGame) {
      return;
    }

    void refetchDetail();
  }, [publicCrosswordData.finishedGame, refetchDetail]);

  const isBusy = isStarting;
  const showLoading = !user.authLoaded || detailIsLoading;

  if (showLoading) {
    return (
      <div className={styles.loading}>
        <Spinner variant={GameType.CROSSWORD} size="large" />
      </div>
    );
  }

  if (!detail || detailError) {
    return (
      <div className={styles.state}>
        <p className={styles.state_text}>{t("unavailable_message")}</p>
      </div>
    );
  }

  return isPlaying ? (
    <CrosswordGameProvider
      gameType={GameType.CROSSWORD}
      setStartGame={handleStartGameChange}
      leaderboard={detail.leaderboard}
      publicGameConfig={detail.config}
      currentPlayerAttemptId={detail.currentAttemptId}
    >
      <CrosswordModeProvider mode="public" gameType={GameType.CROSSWORD}>
        <Crossword />
      </CrosswordModeProvider>
    </CrosswordGameProvider>
  ) : (
    <PublicGameLanding
      gameType={GameType.CROSSWORD}
      topic={detail.topic}
      ownerName={detail.ownerName}
      locale={detail.locale}
      difficulty={detail.difficulty}
      gameConfig={detail.config}
      attemptStatus={detail.attemptStatus}
      alreadyPlayed={detail.alreadyPlayed}
      leaderboard={detail.leaderboard.map((entry) => ({
        ...entry,
        endedAt: entry.endedAt,
      }))}
      currentPlayerAttemptId={detail.currentAttemptId}
      isAuthenticated={user.isAuthenticated}
      playerName={guestName}
      onPlayerNameChange={setGuestName}
      onPlay={() => { void handlePlay(); }}
      isStarting={isBusy}
    />
  );
};

export default PublicCrosswordPage;
