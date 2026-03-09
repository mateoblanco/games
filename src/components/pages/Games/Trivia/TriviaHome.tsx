'use client';

import Prompt from "@/components/Prompt/Prompt";
import { GameConfig, GameMode, GameType, TriviaGameConfig } from "@/store/atoms/common";
import { useAtom } from "jotai";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import StartThemedGame from "@/components/common/StartGame/StartThemedGame/StartThemedGame";
import StartDailyGame from "@/components/common/StartGame/StartDailyGame/StartDailyGame";
import { useSetEmptyData } from "@/store/atoms/setters";
import Trivia from "@/components/Trivia/Trivia";
import { triviaDailyAtom, triviaThemedAtom } from "@/store/atoms/triviaAtom";
import { Difficulty } from "@/server/logic/types";
import ToggleGroup from "@/components/base/ToggleGroup/ToggleGroup";
import styles from './TriviaHome.module.scss';
import { useTriviaQueries } from "@/hooks/GameQueries/useTriviaQueries";
import { TriviaModeProvider } from "@/components/Trivia/TriviaModeProvider";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useUser } from "@/providers/UserProvider";

const TriviaHome = () => {
  const [uiData, setUiData] = useAtom(uiAtom);

  const [themedTriviaData, setThemedTriviaData] = useAtom(triviaThemedAtom);
  const [dailyTriviaData, setDailyTriviaData] = useAtom(triviaDailyAtom);
  const [mode, setMode] = useState<GameMode>("themed");
  const t = useTranslations("Prompt");
  const setEmptyData = useSetEmptyData();

  const { themed, daily } = useTriviaQueries();
  const dailyIsLoading = daily.isLoading;
  const onGetDaily = daily.onGetDaily;

  const triviaData = mode === "daily" ? dailyTriviaData : themedTriviaData;
  const setTriviaData = mode === "daily" ? setDailyTriviaData : setThemedTriviaData;
  const activeQuery = mode === "daily" ? daily : themed;
  const { dailyStatusLoaded } = useUser();
  const dailyAlreadyPlayed = dailyTriviaData.dailyAlreadyPlayed;

  useEffect(() => {
    setUiData(prev => ({ ...prev, gameActive: GameType.TRIVIA, isPlaying: false }));
  }, []);


  useEffect(() => {
    if (mode !== "daily") {
      return;
    }

    if (!dailyStatusLoaded) {
      return;
    }

    if (dailyAlreadyPlayed) {
      return;
    }

    if (dailyTriviaData.questions.length > 0 || dailyIsLoading) {
      return;
    }

    onGetDaily();
  }, [mode, dailyStatusLoaded, dailyAlreadyPlayed, dailyTriviaData.questions.length, dailyIsLoading, onGetDaily]);

  const handleStartGameChange = (start: boolean) => {
    setUiData(prev => ({ ...prev, isPlaying: start }));
  };


  const handleStart = () => {
    if (mode === "daily" && dailyTriviaData.questions.length === 0) {
      return;
    }
    handleStartGameChange(true);
  };

  const handleCancel = () => {
    setEmptyData(mode);
    handleStartGameChange(false);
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

  const handleGameModeChange = (nextMode: GameMode) => {
    setMode(nextMode);
    handleStartGameChange(false);
  };

  const renderThemedGame = () => {
    if (uiData.isPlaying) {
      return (
        <TriviaModeProvider mode="themed">
          <Trivia setStartGame={handleStartGameChange} />
        </TriviaModeProvider>
      );
    }

    return (
      <StartThemedGame
        isLoading={themed.isLoading}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.TRIVIA}
        gameConfig={themedTriviaData.gameConfig}
        onConfigChange={handleConfigChange}
        difficulty={themedTriviaData.difficulty}
        topic={themedTriviaData.topic}
      />
    );
  };

  const renderDailyGame = () => {
    if (uiData.isPlaying) {
      return (
        <TriviaModeProvider mode="daily">
          <Trivia setStartGame={handleStartGameChange} />
        </TriviaModeProvider>
      );
    }

    return (
      <StartDailyGame
        isLoading={daily.isLoading}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.TRIVIA}
        gameConfig={dailyTriviaData.gameConfig}
        onConfigChange={handleConfigChange}
        difficulty={dailyTriviaData.difficulty}
        alreadyPlayedToday={dailyAlreadyPlayed}
        dailyStatusLoaded={dailyStatusLoaded}
      />
    );
  };

  const hasGeneratedTrivia = triviaData.questions.length > 0;
  const gameShouldBeShown = mode === "daily" || activeQuery.isLoading || hasGeneratedTrivia;
  const promptShouldBeShown = mode === "themed" && !gameShouldBeShown;

  return (
    <>
      <div className={styles.container}>
        {!uiData.isPlaying && (
          <ToggleGroup
            value={mode}
            gameType={GameType.TRIVIA}
            onChange={(value) => handleGameModeChange(value as GameMode)}
            options={[
              { label: t("game_mode_themed"), value: "themed" },
              { label: t("game_mode_daily"), value: "daily" },
            ]}
          />
        )}

        {promptShouldBeShown && (
          <Prompt
            onGenerateThemed={themed.onGenerate}
            heading={t("heading_trivia")}
            gameType={GameType.TRIVIA}
            difficulty={themedTriviaData.difficulty}
            topic={themedTriviaData.topic}
            exploreTopics={themedTriviaData.exploreTopics.topics}
            exploreTopicsLoaded={themedTriviaData.exploreTopics.loaded}
            onSetTopic={handleTopicChange}
            onSetDifficulty={handleDifficultyChange}
          />
        )}

        {gameShouldBeShown && (mode === "daily" ? renderDailyGame() : renderThemedGame())}
      </div>
    </>
  );
};

export default TriviaHome;
