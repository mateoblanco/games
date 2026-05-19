'use client';

import Button from "@/components/base/Button/Button";
import Pill from "@/components/base/Pill/Pill";
import Select from "@/components/base/Select/Select";
import ToggleGroup from "@/components/base/ToggleGroup/ToggleGroup";
import { AuthSignInButton } from "@/components/common/AuthRedirectButtons/AuthRedirectButtons";
import { Difficulty } from "@/server/logic/types";
import { GameType } from "@/store/atoms/common";
import WorldIcon from "@/assets/icons/world.svg";
import classNames from "classnames";
import { useLocale, useTranslations } from "next-intl";
import styles from "./TopicLandingCard.module.scss";
import { motion } from "motion/react";
import { useUser } from "@/providers/UserProvider";
import { canGuestAccessGameMode } from "@/config/games";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { useDeviceType } from "@/hooks/useDeviceType";
import { getLanguageLabel, getLanguageOptions } from "@/lib/languageOptions";
import {
  getRelatedTopicLinks,
  getTopicLandingCategory,
  getTopicLandingCopyVariant,
} from "./topicLandingCopy";

type Props = {
  gameType: GameType.CROSSWORD | GameType.TRIVIA;
  topic: string;
  difficulty: Difficulty;
  language: string;
  isAuthenticated: boolean;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onLanguageChange: (language: string) => void;
  onPlay: () => void;
};


export default function TopicLandingCard(props: Props) {
  const locale = useLocale();
  const tPrompt = useTranslations("Prompt");
  const tGames = useTranslations("Games.Common");
  const user = useUser();
  const { isMobile } = useDeviceType();

  const isCrossword = props.gameType === GameType.CROSSWORD;
  const topicCategory = getTopicLandingCategory(props.topic);
  const copyVariant = getTopicLandingCopyVariant(topicCategory);
  const relatedTopics = getRelatedTopicLinks({
    topic: props.topic,
    locale,
    gameType: props.gameType,
  });
  const languageLabel = getLanguageLabel(locale, props.language);
  const copyKeyPrefix = isCrossword ? "crossword" : "trivia";
  const heading = tPrompt(`topic_landing_heading_${copyKeyPrefix}_${copyVariant}`, {
    topic: props.topic,
    language: languageLabel,
  });
  const subtitle = tPrompt(`topic_landing_subtitle_${copyKeyPrefix}_${copyVariant}`, {
    topic: props.topic,
    language: languageLabel,
  });
  const subtitleLines = subtitle.split(/(?<=\.)\s+/).filter(Boolean);
  const playLabel = isCrossword
    ? tPrompt("topic_landing_play_crossword")
    : tPrompt("topic_landing_play_trivia");
  const relatedTopicsHeading = relatedTopics.hasCategory
    ? tPrompt("topic_landing_related_topics")
    : tPrompt("topic_landing_other_topics");
  const languageOptions = getLanguageOptions(locale);

  const themedQuota = props.gameType === GameType.CROSSWORD
    ? user.themedGenerationLimits.crossword
    : user.themedGenerationLimits.trivia;
  const isPlanLimitBlocked = user.isAuthenticated
    && themedQuota.remaining !== null
    && themedQuota.remaining <= 0;
  const guestCanGenerate = canGuestAccessGameMode(props.gameType, "themed");
  const canPlayAsGuest = !props.isAuthenticated && guestCanGenerate && user.guestThemedTrial.available;

  const requiresAuthForCurrentPrompt = !guestCanGenerate;

  const isAccessBlocked = requiresAuthForCurrentPrompt && !user.isAuthenticated;

  const shouldUseThemedMessageLayout = isAccessBlocked || isPlanLimitBlocked;


  const containerClassName = classNames(styles.container, {
    [styles.crossword]: props.gameType === GameType.CROSSWORD,
    [styles.trivia]: props.gameType === GameType.TRIVIA,
  });

  const containerLayoutId = shouldUseThemedMessageLayout ? 'guest-themed-message' : 'prompt-to-start-game';
  const containerInnerLayoutId = shouldUseThemedMessageLayout ? 'guest-themed-message-inner' : 'prompt-to-start-game-inner';


  const handleDifficultyChange = (value: Difficulty) => {
    props.onDifficultyChange(value);
    trackEvent({
      eventName: "ChangeDifficulty",
      gameType: props.gameType,
      isGuest: !user.isAuthenticated,
      mode: "themed",
      difficulty: value,
    })
  }


  return (
    <>
      <motion.div className={styles.heading_container}
        initial={{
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
        }}
      >
        <h1 className={styles.heading}>{heading}</h1>
        <p className={styles.subtitle}>
          {subtitleLines.map((line, index) => (
            <span key={`${copyVariant}-${index}`}>
              {line}
              {index < subtitleLines.length - 1 ? <br /> : null}
            </span>
          ))}
        </p>
      </motion.div>

      <motion.div
        className={containerClassName}
        layoutId={containerLayoutId}
        style={({
          borderRadius: 24,
        } as React.CSSProperties)}
      >
        <motion.div key="inner-container" className={styles.inner_container} layoutId={containerInnerLayoutId} style={{
          borderRadius: 22,
        }} />

        <motion.div className={styles.content}
          animate={{
            opacity: 1,
            filter: "blur(0px)",
          }}
          exit={{
            opacity: 0,
            filter: "blur(4px)",
          }}
          initial={{
            opacity: 0,
            filter: "blur(4px)",
          }}
          transition={{
            delay: 0.2,
          }}
        >

          <motion.div
            key="actions"
            className={styles.actions}
            style={{
              transformOrigin: 'center',
            } as React.CSSProperties}

          >
              <div className={styles.field_container}>

                <label className={styles.label} htmlFor="difficulty">{tPrompt("topic_landing_difficulty_label")}</label>

                <ToggleGroup
                  value={props.difficulty}
                  onChange={(value) => handleDifficultyChange(value as Difficulty)}
                  options={[
                    { label: tGames('difficulty_easy'), value: Difficulty.EASY },
                    { label: tGames('difficulty_medium'), value: Difficulty.MEDIUM },
                    { label: tGames('difficulty_hard'), value: Difficulty.HARD },
                  ]} />
              </div>

              <div className={styles.field_container}>
                <label className={styles.label} htmlFor="language">{tPrompt("topic_landing_language_label")}</label>

                <Select
                  options={languageOptions}
                  value={props.language}
                  onValueChange={(value) => {
                    props.onLanguageChange(value);
                    trackEvent({
                      eventName: "ChangeGameLanguage",
                      gameType: props.gameType,
                      isGuest: !user.isAuthenticated,
                      mode: "themed",
                      language: value,
                    })
                  }}
                  config={{
                    icon: isMobile ? null : WorldIcon,
                    align: 'start',
                  }}
                />
              </div>


          </motion.div>
          <div className={styles.actions}>
            {(props.isAuthenticated || canPlayAsGuest) ? (
              <Button
                type="button"
                label={playLabel}
                variant={props.gameType}
                onClick={props.onPlay}
                fullWidth={true}
              />
            ) : (
              <AuthSignInButton mode="modal" oauthFlow="redirect">
                <Button
                  type="button"
                  label={tPrompt("topic_landing_sign_in_to_play")}
                  variant={props.gameType}
                  fullWidth={true}
                />
              </AuthSignInButton>
            )}
          </div>

          {relatedTopics.topics.length > 0 ? (
            <div className={styles.related_topics}>
              <p className={styles.related_topics_heading}>{relatedTopicsHeading}</p>

              <div className={styles.related_topics_list}>
                {relatedTopics.topics.map((relatedTopic) => (
                  <Pill
                    key={relatedTopic.href}
                    href={relatedTopic.href}
                    label={relatedTopic.label}
                    variant={props.gameType}
                    small={true}
                  />
                ))}
              </div>
            </div>
          ) : null}

        </motion.div>

      </motion.div>





    </>
  );
}
