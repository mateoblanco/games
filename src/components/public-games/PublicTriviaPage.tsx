'use client';

import { useMutation, useQuery } from "@tanstack/react-query";
import { useAtom, useSetAtom } from "jotai";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import Spinner from "@/components/base/Spinner/Spinner";
import Trivia from "@/components/Trivia/Trivia";
import { TriviaGameProvider } from "@/components/Trivia/TriviaGameProvider";
import { TriviaModeProvider } from "@/components/Trivia/TriviaModeProvider";
import PublicGameLanding from "@/components/public-games/PublicGameLanding";
import { useAddErrorToast } from "@/hooks/GameQueries/useAddErrorToast";
import { useTriviaQueries } from "@/hooks/GameQueries/useTriviaQueries";
import { useOrpc } from "@/providers/OrpcProvider";
import { useUser } from "@/providers/UserProvider";
import { GameType, TimerMode } from "@/store/atoms/common";
import { useSetEmptyData } from "@/store/atoms/setters";
import { triviaPublicAtom } from "@/store/atoms/triviaAtom";
import { uiAtom } from "@/store/atoms/uiAtom";
import styles from "./PublicPage.module.scss";
import { useDeviceType } from "@/hooks/useDeviceType";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

type Props = {
  locale: string;
  publicGameId: string;
};

const PublicTriviaPage = ({ locale, publicGameId }: Props) => {
  const { client } = useOrpc();
  const user = useUser();
  const t = useTranslations("Games.Public");
  const addErrorToast = useAddErrorToast();
  const setUiData = useSetAtom(uiAtom);
  const [guestName, setGuestName] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [publicTriviaData, setPublicTriviaData] = useAtom(triviaPublicAtom);
  const { triviaActions } = useTriviaQueries();
  const setEmptyData = useSetEmptyData();

  const { isMobile, isTablet } = useDeviceType();


  useEffect(() => {
    trackEvent({
      eventName: "AccessEvent",
      page: "PublicTriviaHome",
      isGuest: !user.isAuthenticated,
      device: isMobile ? "Mobile" : isTablet ? "Tablet" : "Desktop",
    })
  }, [])

  useEffect(() => {
    setEmptyData("public");
    setUiData((prev) => ({
      ...prev,
      gameActive: GameType.TRIVIA,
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
      gameActive: GameType.TRIVIA,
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
    queryKey: ["publicTriviaDetail", publicGameId, locale],
    queryFn: () => client.publicGameDetail({
      publicGameId,
      gameType: "TRIVIA",
      locale,
    }),
  });

  const hydrateTriviaState = useCallback((snapshot: Awaited<ReturnType<typeof client.triviaSessionState>>) => {
    if (!detail) {
      return;
    }

    setPublicTriviaData((prev) => ({
      ...prev,
      topic: detail.topic,
      difficulty: detail.difficulty,
      language: detail.locale,
      localEvents: [],
      gameConfig: {
        ...prev.gameConfig,
        timer: snapshot.timer.mode === "countdown"
          ? {
              active: snapshot.timer.active,
              mode: TimerMode.COUNTDOWN,
              seconds: snapshot.timer.seconds,
            }
          : prev.gameConfig.timer,
        powerUps: detail.config.powerUps,
      },
    }));

    triviaActions.applyServerSnapshot({
      mode: "public",
      snapshot,
      isSubmitting: false,
    });
  }, [client, detail, setPublicTriviaData, triviaActions]);

  const { mutateAsync: startAsync, isPending: isStarting } = useMutation({
    mutationFn: async () => client.publicTriviaStart({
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
        const snapshot = await client.triviaSessionState({
          sessionId: detail.runtimeSessionId,
        });
        hydrateTriviaState(snapshot);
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
    hydrateTriviaState(response);

    handleStartGameChange(true);
  }, [addErrorToast, client, detail, guestName, handleStartGameChange, hydrateTriviaState, refetchDetail, startAsync, user.isAuthenticated]);

  useEffect(() => {
    if (!publicTriviaData.finishedGame) {
      return;
    }

    void refetchDetail();
  }, [publicTriviaData.finishedGame, refetchDetail]);

  const isBusy = isStarting;
  const showLoading = !user.authLoaded || detailIsLoading;

  if (showLoading) {
    return (
      <div className={styles.loading}>
        <Spinner variant={GameType.TRIVIA} size="large" />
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
    <TriviaGameProvider
      gameType={GameType.TRIVIA}
      setStartGame={handleStartGameChange}
      leaderboard={detail.leaderboard}
      publicGameConfig={detail.config}
      currentPlayerAttemptId={detail.currentAttemptId}
    >
      <TriviaModeProvider mode="public">
        <Trivia />
      </TriviaModeProvider>
    </TriviaGameProvider>
  ) : (
    <PublicGameLanding
      gameType={GameType.TRIVIA}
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

export default PublicTriviaPage;
