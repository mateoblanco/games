'use client';

import { Difficulty } from "@/server/logic/types";
import { GameType } from "@/store/atoms/common";
import styles from "./PublicGameLanding.module.scss";
import classNames from "classnames";
import LeaderBoard from "./LeaderBoard/LeaderBoard";
import { LeaderboardEntry, PublicGameConfig } from "./types";
import PublicGameInfo from "./PublicGameInfo/PublicGameInfo";
import { useTranslations } from "next-intl";
import Button from "../base/Button/Button";
import ToggleGroup from "../base/ToggleGroup/ToggleGroup";
import GuestModal from "./GuestModal/GuestModal";
import { useState } from "react";


type Props = {
  gameType: GameType.CROSSWORD | GameType.TRIVIA;
  topic: string;
  ownerName: string;
  locale: string;
  difficulty: Difficulty;
  gameConfig: PublicGameConfig;
  attemptStatus: "not_started" | "in_progress" | "completed";
  alreadyPlayed: boolean;
  leaderboard: LeaderboardEntry[];
  currentPlayerAttemptId?: string | null;
  isAuthenticated: boolean;
  playerName: string;
  onPlayerNameChange: (value: string) => void;
  onPlay: () => void;
  isStarting: boolean;
};

const PublicGameLanding = (props: Props) => {
  const t = useTranslations("Games.Public");
  const [activeView, setActiveView] = useState<"config" | "leaderboard">("config");
  const isInProgress = props.attemptStatus === "in_progress";
  const shouldPromptGuest = !props.isAuthenticated
    && props.attemptStatus === "not_started"
    && !props.alreadyPlayed;
  const guestModalSessionKey = `${props.isAuthenticated}-${props.attemptStatus}-${props.alreadyPlayed}`;
  const [dismissedGuestModalKey, setDismissedGuestModalKey] = useState<string | null>(null);
  const guestModalOpen = shouldPromptGuest && dismissedGuestModalKey !== guestModalSessionKey;

  const containerClasses = classNames(styles.container, {
    [styles.crossword]: props.gameType === GameType.CROSSWORD,
    [styles.trivia]: props.gameType === GameType.TRIVIA,
  });

  const ctaLabel = props.alreadyPlayed
    ? t("already_played_label")
    : (isInProgress ? t("resume_label") : t("play_label"));

  const title = props.gameType === GameType.CROSSWORD
    ? t("shared_game_title_crossword")
    : t("shared_game_title_trivia");

  const handlePrimaryAction = () => {
    if (props.alreadyPlayed) {
      return;
    }

    if (isInProgress) {
      props.onPlay();
      return;
    }

    if (!props.isAuthenticated) {
      if (props.playerName.trim().length === 0) {
        setDismissedGuestModalKey(null);
        return;
      }

      props.onPlay();
      return;
    }

    props.onPlay();
  };

  const handleContinueAsGuest = () => {
    const normalizedName = props.playerName.trim();
    if (!normalizedName) {
      return;
    }

    props.onPlayerNameChange(normalizedName);
    setDismissedGuestModalKey(guestModalSessionKey);
  };

  return (
    <>
      <div className={styles.wrapper}>
        <div className={styles.heading_container}>
          <h2 className={styles.heading}>{title}</h2>
          <p className={styles.subtitle}>{t("shared_game_subtitle", { ownerName: props.ownerName })}</p>
        </div>
        <div className={containerClasses}>
          <div className={styles.info_column}>
            <ToggleGroup
              value={activeView}
              gameType={props.gameType}
              onChange={(value) => {
                if (value === "config" || value === "leaderboard") {
                  setActiveView(value);
                }
              }}
              options={[
                { label: t("config_title"), value: "config" },
                { label: t("leaderboard_title"), value: "leaderboard" },
              ]}
            />
            {activeView === "config" ? (
              <PublicGameInfo {...props} />
            ) : (
              <LeaderBoard
                leaderboard={props.leaderboard}
                gameType={props.gameType}
                gameConfig={props.gameConfig}
                currentPlayerAttemptId={props.currentPlayerAttemptId}
              />
            )}
          </div>
          <div className={styles.actions_section}>
            {/* <p className={styles.helper}>
              {props.alreadyPlayed
                ? t("already_played_description")
                : t("play_description")}
            </p> */}
            <Button
              type="button"
              variant={props.gameType}
              label={ctaLabel}
              onClick={handlePrimaryAction}
              isLoading={props.isStarting}
              disabled={props.alreadyPlayed}
              fullWidth
            />
          </div>
        </div>
      </div>

      {!props.isAuthenticated && !isInProgress && (
        <GuestModal
          open={guestModalOpen}
          playerName={props.playerName}
          onPlayerNameChange={props.onPlayerNameChange}
          onContinueAsGuest={handleContinueAsGuest}
          gameType={props.gameType}
        />
      )}
    </>
  );
};

export default PublicGameLanding;
