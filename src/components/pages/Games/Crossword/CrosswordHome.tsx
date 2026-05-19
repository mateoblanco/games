'use client';

import Crossword from "@/components/Crossword/Crossword";
import { CrosswordGameProvider } from "@/components/Crossword/CrosswordGameProvider";
import { CrosswordModeProvider } from "@/components/Crossword/CrosswordModeProvider";
import Prompt from "@/components/common/Prompt/Prompt";
import StartDailyGame from "@/components/common/StartGame/StartDailyGame/StartDailyGame";
import StartThemedGame from "@/components/common/StartGame/StartThemedGame/StartThemedGame";
import { Difficulty } from "@/server/logic/types";
import ToggleGroup from "@/components/base/ToggleGroup/ToggleGroup";
import { useCrosswordQueries } from "@/hooks/GameQueries/useCrosswordQueries";
import {
  canRestorePreparedThemedState,
  readPreparedCrosswordState,
} from "@/lib/prepared-themed-game";
import { useUser } from "@/providers/UserProvider";
import { GameConfig, GameMode, GameType, CrosswordGameConfig } from "@/store/atoms/common";
import {
  crosswordDailyAtom,
  crosswordThemedAtom,
} from "@/store/atoms/crosswordAtom";
import { useSetEmptyData } from "@/store/atoms/setters";
import { useAtom } from "jotai";
import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import styles from './CrosswordHome.module.scss';
import { uiAtom } from "@/store/atoms/uiAtom";
import DailyGames from "@/components/common/DailyGames/DailyGames";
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

const CrosswordHome = () => {

  const [uiData, setUiData] = useAtom(uiAtom);
  const user = useUser();
  const { dailyStatusLoaded, isAuthenticated } = user;

  const [themedCrosswordData, setThemedCrosswordData] = useAtom(crosswordThemedAtom);
  const [dailyCrosswordData, setDailyCrosswordData] = useAtom(crosswordDailyAtom);
  const [mode, setMode] = useState<GameMode>("themed");
  const [selectedStarterGame, setSelectedStarterGame] = useState<SelectedStarterGame | null>(null);
  const t = useTranslations('Prompt');
  const tOnBoardingGames = useTranslations("Games.Crossword.OnBoardingGames");
  const setEmptyData = useSetEmptyData();

  const { themed, daily } = useCrosswordQueries();

  const crosswordData = mode === "daily" ? dailyCrosswordData : themedCrosswordData;
  const setCrosswordData = mode === "daily" ? setDailyCrosswordData : setThemedCrosswordData;
  const activeQuery = mode === "daily" ? daily : themed;
  const [isPromptFocused, setIsPromptFocused] = useState(false);
  const hasTrackedGuestTrialShownRef = useRef(false);
  useTrackAccessEvent({ page: "CrosswordHome" });


  useEffect(() => {
    setUiData(prev => ({ ...prev, gameActive: GameType.CROSSWORD, isPublicGame: false, isPlaying: false }));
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

    const preparedState = readPreparedCrosswordState();
    if (!preparedState) {
      return;
    }

    setThemedCrosswordData((prev) => ({
      ...prev,
      preparedToken: preparedState.preparedToken,
      topic: preparedState.topic,
      language: preparedState.language,
      difficulty: preparedState.difficulty,
      gameConfig: preparedState.gameConfig,
    }));
  }, [
    setThemedCrosswordData,
    user.dailyStatusLoaded,
    user.guestThemedTrial.available,
    user.isAuthenticated,
  ]);

  const handleStartGameChange = (start: boolean) => {
    setUiData(prev => ({ ...prev, isPlaying: start }));
  };

  const handleStart = async () => {
    if (mode === "daily" && dailyCrosswordData.dailyAvailability !== "available") {
      return;
    }

    if (mode === "themed") {
      if (selectedStarterGame) {
        await themed.onGetStarter(selectedStarterGame);
        handleStartGameChange(true);
        setSelectedStarterGame(null);
        return;
      }

      if (!themedCrosswordData.preparedToken) {
        return;
      }
    }

    await activeQuery.onStart?.();
    handleStartGameChange(true);
  };

  const handleCancel = () => {
    activeQuery.cancel();
    setEmptyData(mode === "daily" ? "crossword-daily" : "crossword-themed");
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
    setThemedCrosswordData(prev => ({
      ...prev,
      topic: params.topic,
      difficulty: params.difficulty,
      language: params.locale,
    }));
  };

  const handleConfigChange = (config: GameConfig) => {
    setCrosswordData(prev => ({
      ...prev,
      gameConfig: config as CrosswordGameConfig,
    }));
  };

  const handleTopicChange = (topic: string) => {
    setCrosswordData(prev => ({
      ...prev,
      topic,
    }));
  };

  const handleDifficultyChange = (difficulty: Difficulty) => {
    setCrosswordData(prev => ({
      ...prev,
      difficulty,
    }));
  };

  const handleLanguageChange = (language: string) => {
    setCrosswordData(prev => ({
      ...prev,
      language,
    }));
  };

  const handleGameModeChange = (nextMode: GameMode) => {
    trackEvent({
      eventName: "ClickSwitchGameMode",
      gameType: GameType.CROSSWORD,
      mode: nextMode,
      isGuest: !isAuthenticated,
    })
    setMode(nextMode);
    setSelectedStarterGame(null);
    handleStartGameChange(false);
  };

  const renderThemedGame = () => {
    const gameAlreadyStarted = themedCrosswordData.gameTime.minutes > 0 || themedCrosswordData.gameTime.seconds > 0;

    if (uiData.isPlaying || gameAlreadyStarted) {
      return (
        <CrosswordGameProvider
          gameType={GameType.CROSSWORD}
          setStartGame={handleStartGameChange}
        >
          <CrosswordModeProvider mode="themed" gameType={GameType.CROSSWORD}>
            <Crossword />
          </CrosswordModeProvider>
        </CrosswordGameProvider>
      );
    }

    return (
      <StartThemedGame
        starterGame={selectedStarterGame !== null}
        isLoading={themed.isLoading}
        isStarting={themed.isStarting}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.CROSSWORD}
        gameConfig={themedCrosswordData.gameConfig}
        onConfigChange={handleConfigChange}
        difficulty={themedCrosswordData.difficulty}
        topic={themedCrosswordData.topic}
        language={themedCrosswordData.language}
      />
    );
  };

  const renderDailyGame = () => {
    const gameAlreadyStarted = dailyCrosswordData.gameTime.minutes > 0 || dailyCrosswordData.gameTime.seconds > 0;

    if (uiData.isPlaying || gameAlreadyStarted) {
      return (
        <CrosswordGameProvider
          gameType={GameType.CROSSWORD}
          setStartGame={handleStartGameChange}
        >
          <CrosswordModeProvider mode="daily" gameType={GameType.CROSSWORD}>
            <Crossword />
          </CrosswordModeProvider>
        </CrosswordGameProvider>
      );
    }

    return (
      <StartDailyGame
        isLoading={daily.isLoading}
        isStarting={daily.isStarting}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.CROSSWORD}
        gameConfig={dailyCrosswordData.gameConfig}
        onConfigChange={handleConfigChange}
        dailyStatusLoaded={dailyStatusLoaded}
        language={dailyCrosswordData.language}
      />
    );
  };

  const themedLimitReached = isAuthenticated
    && user.themedGenerationLimits.crossword.remaining !== null
    && user.themedGenerationLimits.crossword.remaining <= 0;
  const guestTrialReady = !isAuthenticated && user.authLoaded && dailyStatusLoaded;
  const guestCanPlayThemed = guestTrialReady && user.guestThemedTrial.available;

  const starterGameSelected = mode === "themed" && !isAuthenticated && user.authLoaded && selectedStarterGame !== null;
  const hasPreparedCrossword =
    mode === "daily"
      ? dailyCrosswordData.dailyGameSelected || (Boolean(crosswordData.game.grid?.length) && crosswordData.game.annotations.length > 0)
      : Boolean(themedCrosswordData.preparedToken) || (Boolean(crosswordData.game.grid?.length) && crosswordData.game.annotations.length > 0);

  const gameShouldBeShown = activeQuery.isLoading || activeQuery.isStarting || hasPreparedCrossword || starterGameSelected;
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
      gameType: GameType.CROSSWORD,
      surface: "home",
    });
  }, [isAuthenticated, promptShouldBeShown]);

  return (
    <div className={styles.container}>
      <LayoutGroup>
        <AnimatePresence mode="popLayout">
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
                  gameType={GameType.CROSSWORD}
                  onChange={(value) => handleGameModeChange(value as GameMode)}
                  options={[
                    { label: t('game_mode_themed'), value: 'themed' },
                    { label: t('game_mode_daily'), value: 'daily' },
                  ]}
                />
              </motion.div>
            )}

            {limitReachedMessageShouldBeShown
              && <motion.div className={styles.prompt_container}>
                <GuestThemedMessage gameType={GameType.CROSSWORD} variant="limit-reached" />
              </motion.div>
            }

            {authLoadingShouldBeShown && (
              <motion.div className={styles.prompt_container}>
                <Spinner variant={GameType.CROSSWORD} size="large" />
              </motion.div>
            )}

            {onBoardingGamesShouldBeShown && <motion.div className={styles.prompt_container}>
              <OnBoardingGames
                gameType="CROSSWORD"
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
                  onSetTopic={handleTopicChange}
                  onSetDifficulty={handleDifficultyChange}
                  onSetLanguage={handleLanguageChange}
                  gameType={GameType.CROSSWORD}
                  difficulty={themedCrosswordData.difficulty}
                  topic={themedCrosswordData.topic}
                  language={themedCrosswordData.language}
                  exploreTopics={themedCrosswordData.exploreTopics.topics || []}
                  isFocused={isPromptFocused}
                  setIsFocused={setIsPromptFocused}
                  heading={t('heading_crossword')}
                />

              </motion.div>
            )}

            {dailyGamesShouldBeShown && (
              <motion.div className={styles.prompt_container}>

                <DailyGames
                  heading={t('heading_daily_crossword')}
                  gameType={GameType.CROSSWORD}
                  dailyStatusLoaded={dailyStatusLoaded}
                  dailyAvailability={dailyCrosswordData.dailyAvailability}
                  onSelectDate={(dateKey) => { void daily.onGetDaily(dateKey); }}
                  playedByDateLocale={dailyCrosswordData.dailyPlayedByDateLocale}
                />
              </motion.div>
            )}

          </div>}

          {gameShouldBeShown && (mode === "daily" ? renderDailyGame() : renderThemedGame())}
        </AnimatePresence>
      </LayoutGroup>
    </div>

  );
}

export default CrosswordHome;
