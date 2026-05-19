'use client';

import Prompt from "@/components/common/Prompt/Prompt";
import { GameConfig, GameMode, GameType, TriviaGameConfig } from "@/store/atoms/common";
import { useAtom } from "jotai";
import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import StartThemedGame from "@/components/common/StartGame/StartThemedGame/StartThemedGame";
import StartDailyGame from "@/components/common/StartGame/StartDailyGame/StartDailyGame";
import { useSetEmptyData } from "@/store/atoms/setters";
import Trivia from "@/components/Trivia/Trivia";
import { TriviaGameProvider } from "@/components/Trivia/TriviaGameProvider";
import { triviaDailyAtom, triviaThemedAtom } from "@/store/atoms/triviaAtom";
import { Difficulty } from "@/server/logic/types";
import ToggleGroup from "@/components/base/ToggleGroup/ToggleGroup";
import styles from './TriviaHome.module.scss';
import { useTriviaQueries } from "@/hooks/GameQueries/useTriviaQueries";
import {
  canRestorePreparedThemedState,
  readPreparedTriviaState,
} from "@/lib/prepared-themed-game";
import { TriviaModeProvider } from "@/components/Trivia/TriviaModeProvider";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useUser } from "@/providers/UserProvider";
import DailyGames from "@/components/common/DailyGames/DailyGames";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import GuestThemedMessage from "@/components/common/ThemedMessage/ThemedMessage";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import OnBoardingGames from "@/components/common/OnBoardingGames/OnBoardingGames";
import Spinner from "@/components/base/Spinner/Spinner";
import { useTrackAccessEvent } from "@/hooks/useTrackAccessEvent";

type SelectedStarterGame = {
  slug: string;
  locale: string;
  topic: string;
  difficulty: Difficulty;
};

const TriviaHome = () => {
  const [uiData, setUiData] = useAtom(uiAtom);

  const [themedTriviaData, setThemedTriviaData] = useAtom(triviaThemedAtom);
  const [dailyTriviaData, setDailyTriviaData] = useAtom(triviaDailyAtom);
  const [mode, setMode] = useState<GameMode>("themed");
  const [selectedStarterGame, setSelectedStarterGame] = useState<SelectedStarterGame | null>(null);
  const t = useTranslations("Prompt");
  const tOnBoardingGames = useTranslations("Games.Trivia.OnBoardingGames");
  const setEmptyData = useSetEmptyData();

  const { themed, daily } = useTriviaQueries();

  const triviaData = mode === "daily" ? dailyTriviaData : themedTriviaData;
  const setTriviaData = mode === "daily" ? setDailyTriviaData : setThemedTriviaData;
  const activeQuery = mode === "daily" ? daily : themed;
  const user = useUser();
  const { dailyStatusLoaded, isAuthenticated } = user;
  const [isPromptFocused, setIsPromptFocused] = useState(false);
  const hasTrackedGuestTrialShownRef = useRef(false);
  useTrackAccessEvent({ page: "TriviaHome" });

  useEffect(() => {
    setUiData(prev => ({ ...prev, gameActive: GameType.TRIVIA, isPublicGame: false, isPlaying: false }));
  }, [setUiData]);

  useLayoutEffect(() => {
    const canRestorePrepared = canRestorePreparedThemedState({
      isAuthenticated: user.isAuthenticated,
      dailyStatusLoaded: user.dailyStatusLoaded,
      guestThemedTrialAvailable: user.guestThemedTrial.available,
    });

    if (!canRestorePrepared) {
      return;
    }

    const preparedState = readPreparedTriviaState();
    if (!preparedState) {
      return;
    }

    setThemedTriviaData((prev) => ({
      ...prev,
      preparedToken: preparedState.preparedToken,
      topic: preparedState.topic,
      language: preparedState.language,
      difficulty: preparedState.difficulty,
      gameConfig: preparedState.gameConfig,
    }));
  }, [
    setThemedTriviaData,
    user.dailyStatusLoaded,
    user.guestThemedTrial.available,
    user.isAuthenticated,
  ]);

  const handleStartGameChange = (start: boolean) => {
    setUiData(prev => ({ ...prev, isPlaying: start }));
  };


  const handleStart = async () => {
    if (mode === "daily" && dailyTriviaData.dailyAvailability !== "available") {
      return;
    }

    if (mode === "themed") {
      if (selectedStarterGame) {
        await themed.onGetStarter(selectedStarterGame);
        handleStartGameChange(true);
        setSelectedStarterGame(null);
        return;
      }

      if (!themedTriviaData.preparedToken) {
        return;
      }
    }

    await activeQuery.onStart?.();
    handleStartGameChange(true);
  };

  const handleCancel = () => {
    activeQuery.cancel();
    setEmptyData(mode);
    setSelectedStarterGame(null);
    handleStartGameChange(false);
  };

  const handleGetStarter = async (params: {
    slug: string;
    locale: string;
    topic: string;
    difficulty: Difficulty;
  }) => {
    setSelectedStarterGame(params);
    setThemedTriviaData(prev => ({
      ...prev,
      topic: params.topic,
      difficulty: params.difficulty,
      language: params.locale,
    }));
  };

  const handleConfigChange = (config: GameConfig) => {
    setTriviaData(prev => ({
      ...prev,
      gameConfig: config as TriviaGameConfig,
    }));
  };

  const handleTopicChange = (topic: string) => {
    setTriviaData(prev => ({
      ...prev,
      topic,
    }));
  };

  const handleDifficultyChange = (difficulty: Difficulty) => {
    setTriviaData(prev => ({
      ...prev,
      difficulty,
    }));
  };

  const handleLanguageChange = (language: string) => {
    setTriviaData(prev => ({
      ...prev,
      language,
    }));
  };

  const handleGameModeChange = (nextMode: GameMode) => {
    trackEvent({
      eventName: "ClickSwitchGameMode",
      gameType: GameType.TRIVIA,
      mode: nextMode,
      isGuest: !isAuthenticated,
    })
    setMode(nextMode);
    setSelectedStarterGame(null);
    handleStartGameChange(false);
  };

  const renderThemedGame = () => {
    if (uiData.isPlaying) {
      return (
        <TriviaGameProvider
          gameType={GameType.TRIVIA}
          setStartGame={handleStartGameChange}
        >
          <TriviaModeProvider mode="themed">
            <Trivia />
          </TriviaModeProvider>
        </TriviaGameProvider>
      );
    }

    return (
      <StartThemedGame
        starterGame={selectedStarterGame !== null}
        isLoading={themed.isLoading}
        isStarting={themed.isStarting}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.TRIVIA}
        gameConfig={themedTriviaData.gameConfig}
        onConfigChange={handleConfigChange}
        difficulty={themedTriviaData.difficulty}
        topic={themedTriviaData.topic}
        language={themedTriviaData.language}
      />
    );
  };

  const renderDailyGame = () => {
    if (uiData.isPlaying) {
      return (
        <TriviaGameProvider
          gameType={GameType.TRIVIA}
          setStartGame={handleStartGameChange}
        >
          <TriviaModeProvider mode="daily">
            <Trivia />
          </TriviaModeProvider>
        </TriviaGameProvider>
      );
    }

    return (
      <StartDailyGame
        isLoading={daily.isLoading}
        isStarting={daily.isStarting}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.TRIVIA}
        gameConfig={dailyTriviaData.gameConfig}
        onConfigChange={handleConfigChange}
        dailyStatusLoaded={dailyStatusLoaded}
        language={dailyTriviaData.language}
      />
    );
  };

  const themedLimitReached = isAuthenticated
    && user.themedGenerationLimits.trivia.remaining !== null
    && user.themedGenerationLimits.trivia.remaining <= 0;
  const guestTrialReady = !isAuthenticated && user.authLoaded && dailyStatusLoaded;
  const guestCanPlayThemed = guestTrialReady && user.guestThemedTrial.available;
  const starterGameSelected = mode === "themed" && !isAuthenticated && user.authLoaded && selectedStarterGame !== null;
  const hasPreparedTrivia =
    mode === "daily"
      ? dailyTriviaData.dailyGameSelected || triviaData.questions.length > 0
      : Boolean(themedTriviaData.preparedToken) || triviaData.questions.length > 0;
  const gameShouldBeShown = activeQuery.isLoading || activeQuery.isStarting || hasPreparedTrivia || starterGameSelected;
  const limitReachedMessageShouldBeShown = mode === "themed" && themedLimitReached && !gameShouldBeShown;
  const authLoadingShouldBeShown =
    mode === "themed"
    && !gameShouldBeShown
    && !limitReachedMessageShouldBeShown
    && (!user.authLoaded || (!isAuthenticated && !dailyStatusLoaded));
  const promptShouldBeShown =
    mode === "themed"
    && !gameShouldBeShown
    && !limitReachedMessageShouldBeShown
    && user.authLoaded
    && (isAuthenticated || guestCanPlayThemed);
  const onBoardingGamesShouldBeShown =
    mode === "themed"
    && !gameShouldBeShown
    && !limitReachedMessageShouldBeShown
    && guestTrialReady
    && !user.guestThemedTrial.available;
  const dailyGamesShouldBeShown = mode === "daily" && !gameShouldBeShown;

  useEffect(() => {
    if (!promptShouldBeShown || isAuthenticated) {
      return;
    }

    if (hasTrackedGuestTrialShownRef.current) {
      return;
    }

    hasTrackedGuestTrialShownRef.current = true;
    void trackEvent({
      eventName: "GuestThemedTrialShown",
      gameType: GameType.TRIVIA,
      surface: "home",
    });
  }, [isAuthenticated, promptShouldBeShown]);

  return (
    <LayoutGroup>
      <AnimatePresence mode="popLayout">

        <div className={styles.container}>
          {(promptShouldBeShown || (!uiData.isPlaying && !gameShouldBeShown)) && <div className={styles.content}>

            {!uiData.isPlaying && !gameShouldBeShown && (
              <motion.div initial={{
                opacity: 0,
                y: 20,
              }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{
                  opacity: 0,
                  y: 20,
                }}
                transition={{
                  delay: 0.1,
                }}>

                <ToggleGroup
                  value={mode}
                  gameType={GameType.TRIVIA}
                  onChange={(value) => handleGameModeChange(value as GameMode)}
                  options={[
                    { label: t("game_mode_themed"), value: "themed" },
                    { label: t("game_mode_daily"), value: "daily" },
                  ]}
                />
              </motion.div>
            )}

            {/* {guestThemedMessageShouldBeShown && (
              <motion.div className={styles.prompt_container}>
                <GuestThemedMessage gameType={GameType.TRIVIA} />
              </motion.div>
            )} */}

            {limitReachedMessageShouldBeShown && (
              <motion.div className={styles.prompt_container}>
                <GuestThemedMessage gameType={GameType.TRIVIA} variant="limit-reached" />
              </motion.div>
            )}

            {authLoadingShouldBeShown && (
              <motion.div className={styles.prompt_container}>
                <Spinner variant={GameType.TRIVIA} size="large" />
              </motion.div>
            )}

            {onBoardingGamesShouldBeShown && <motion.div className={styles.prompt_container}>
              <OnBoardingGames
                gameType="TRIVIA"
                onGetStarter={handleGetStarter}
                title={tOnBoardingGames('heading')}
                subtitle={tOnBoardingGames('subtitle')}
                guestThemedTrialFallback={true}
                trackingSurface="home"
              />
            </motion.div>
            }

            {promptShouldBeShown && (
              <motion.div className={styles.prompt_container}>

                <Prompt
                  onGenerate={themed.onGenerate}
                  heading={t('heading_trivia')}
                  onSetTopic={handleTopicChange}
                  onSetDifficulty={handleDifficultyChange}
                  onSetLanguage={handleLanguageChange}
                  gameType={GameType.TRIVIA}
                  difficulty={themedTriviaData.difficulty}
                  topic={themedTriviaData.topic}
                  exploreTopics={themedTriviaData.exploreTopics.topics || []}
                  language={themedTriviaData.language}
                  isFocused={isPromptFocused}
                  setIsFocused={setIsPromptFocused}
                />
              </motion.div>
            )}

            {dailyGamesShouldBeShown && (
              <motion.div className={styles.prompt_container}>

                <DailyGames
                  heading={t('heading_daily_trivia')}
                  gameType={GameType.TRIVIA}
                  dailyStatusLoaded={dailyStatusLoaded}
                  dailyAvailability={dailyTriviaData.dailyAvailability}
                  playedByDateLocale={dailyTriviaData.dailyPlayedByDateLocale}
                  onSelectDate={(dateKey) => { void daily.onGetDaily(dateKey); }}
                />
              </motion.div>
            )}

          </div>}



          {gameShouldBeShown && (mode === "daily" ? renderDailyGame() : renderThemedGame())}
        </div>
      </AnimatePresence>
    </LayoutGroup>
  );
};

export default TriviaHome;
