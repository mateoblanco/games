import { Difficulty, TopicCategory } from "@/server/logic/types";
import styles from "./OnBoardingGames.module.scss";
import { useLocale, useTranslations } from "next-intl";
import { useOrpc } from "@/providers/OrpcProvider";
import { useQuery } from "@tanstack/react-query";
import classNames from "classnames";
import { motion } from "motion/react";
import Pill from "@/components/base/Pill/Pill";
import { GameType } from "@/store/atoms/common";
import Spinner from "@/components/base/Spinner/Spinner";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { AuthSignUpButton } from "@/components/common/AuthRedirectButtons/AuthRedirectButtons";
import DesignArtsIcon from "@/assets/icons/design_arts.svg";
import FoodIcon from "@/assets/icons/food.svg";
import GeographyIcon from "@/assets/icons/geography.svg";
import MusicIcon from "@/assets/icons/music.svg";
import MoviesIcon from "@/assets/icons/movies.svg";
import NatureIcon from "@/assets/icons/nature.svg";
import PhilosophyIcon from "@/assets/icons/philosophy.svg";
import PsychologyIcon from "@/assets/icons/psychology.svg";
import HistoryIcon from "@/assets/icons/history.svg";
import ScienceIcon from "@/assets/icons/science.svg";
import PopCultureIcon from "@/assets/icons/pop_culture.svg";
import SportsIcon from "@/assets/icons/sports.svg";
import TechnologyIcon from "@/assets/icons/technology.svg";
import SpaceIcon from "@/assets/icons/space.svg";
import { useEffect } from "react";

type OnBoardingGameListItem = {
  slug: string;
  title: string;
  topic: string;
  category?: TopicCategory | null;
  difficulty: Difficulty;
  gameType?: "CROSSWORD" | "TRIVIA";
  locale?: string;
};

type Props = {
  gameType: "CROSSWORD" | "TRIVIA";
  onGetStarter: (params: {
    slug: string;
    locale: string;
    topic: string;
    difficulty: Difficulty;
  }) => Promise<void>,
  title: string,
  subtitle: string,
  guestThemedTrialFallback?: boolean,
  trackingSurface?: "home" | "topic_landing",
};

const categoryBadge = (category: TopicCategory) => {
  let Icon;
  switch (category) {
    case TopicCategory.MOVIES_TV:
      Icon = MoviesIcon;
      break;
    case TopicCategory.POP_CULTURE:
      Icon = PopCultureIcon;
      break;
    case TopicCategory.MUSIC:
      Icon = MusicIcon;
      break;
    case TopicCategory.ARTS_AND_DESIGN:
      Icon = DesignArtsIcon;
      break;
    case TopicCategory.HISTORY:
      Icon = HistoryIcon;
      break;
    case TopicCategory.PHILOSOPHY:
      Icon = PhilosophyIcon;
      break;
    case TopicCategory.PSYCHOLOGY_AND_SOCIETY:
      Icon = PsychologyIcon;
      break;
    case TopicCategory.SCIENCE:
      Icon = ScienceIcon;
      break;
    case TopicCategory.SPACE:
      Icon = SpaceIcon;
      break;
    case TopicCategory.TECHNOLOGY_AND_ENGINEERING:
      Icon = TechnologyIcon;
      break;
    case TopicCategory.NATURE_AND_ANIMALS:
      Icon = NatureIcon;
      break;
    case TopicCategory.GEOGRAPHY:
      Icon = GeographyIcon;
      break;
    case TopicCategory.SPORTS:
      Icon = SportsIcon;
      break;
    case TopicCategory.FOOD_AND_DRINK:
      Icon = FoodIcon;
      break;
    default:
      Icon = null;
      break;
  }

  return <Icon width={14} height={14} />;
}

const OnBoardingGames = (props: Props) => {
  const locale = useLocale();
  const { client } = useOrpc();
  const t = useTranslations("Games.Common.OnBoardingGames");

  const {
    data: starterGamesResponse,
    isLoading: isLoading,
  } = useQuery({
    queryKey: ["onBoardingGames", props.gameType, locale],
    queryFn: () => client.starterGames({
      gameType: props.gameType,
      locale,
    }),
  });
  const starterGames: OnBoardingGameListItem[] = starterGamesResponse?.games ?? [];

  useEffect(() => {
    if (!props.guestThemedTrialFallback || !props.trackingSurface) {
      return;
    }

    void trackEvent({
      eventName: "GuestThemedTrialExhausted",
      gameType: props.gameType,
      surface: props.trackingSurface,
    });
  }, [props.gameType, props.guestThemedTrialFallback, props.trackingSurface]);

  const handleSelectStarterGame = async (game: OnBoardingGameListItem) => {
    trackEvent({
      eventName: "ClickOnBoardingGame",
      gameType: props.gameType,
      isGuest: true,
      topic: game.topic,
    });
    await props.onGetStarter({
      slug: game.slug,
      locale,
      topic: game.topic,
      difficulty: game.difficulty,
    });
  };

  const containerClassName = classNames(styles.container, {
    [styles.crossword]: props.gameType === "CROSSWORD",
    [styles.trivia]: props.gameType === "TRIVIA",
  });
  const pillVariant = props.gameType === "CROSSWORD" ? GameType.CROSSWORD : GameType.TRIVIA;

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
        <h1 className={styles.heading}>{props.title}</h1>

        <p className={styles.subtitle}>
          {props.subtitle}
        </p>
      </motion.div>
      <motion.div
        layoutId="on-boarding-games"
        className={containerClassName}
        style={{ borderRadius: 24 }}
      >
        <motion.div key="inner-container" className={styles.inner_container} layoutId="on-boarding-games-inner" style={{
          borderRadius: 20,
        }} />

        <motion.div className={styles.content} style={{
          borderRadius: 20,
        }}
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

          {isLoading ? (
            <div className={styles.empty_state}>
              <Spinner variant="primary" size="large" />
              <p className={styles.empty_title}>{t('loading_message')}</p>
            </div>
          ) : (
            <div className={styles.list}>

              {starterGames.map((game) => (
                <Pill
                  key={game.slug}
                  onClick={() => handleSelectStarterGame(game)}
                  variant={pillVariant}
                  label={`${game.topic}`}
                  icon={categoryBadge(game.category!)}
                />
              ))}

              <AuthSignUpButton mode="modal" oauthFlow="redirect">
                <Pill
                  key="create-your-own"
                  onClick={() => { 
                    trackEvent({
                      eventName: "ClickLoginFromOnBoardingGames",
                      gameType: props.gameType,
                      isGuest: true,
                    });
                    if (props.guestThemedTrialFallback && props.trackingSurface) {
                      void trackEvent({
                        eventName: "SignupFromGuestThemedTrial",
                        gameType: props.gameType,
                        surface: props.trackingSurface,
                      });
                    }
                  }}
                  variant={pillVariant}
                  label={t('play_your_own_theme_label')}
                  highlight={true}
                />
              </AuthSignUpButton>

            </div>
          )}

        </motion.div>
      </motion.div>
    </>
  );
};

export default OnBoardingGames;
