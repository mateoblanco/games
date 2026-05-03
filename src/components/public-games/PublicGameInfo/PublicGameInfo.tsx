import { GameType, PowerUpType } from "@/store/atoms/common";
import { useTranslations } from "next-intl";
import styles from "./PublicGameInfo.module.scss";
import DifficultyBadge from "@/components/common/DifficultyBadge/DifficultyBadge";
import PowerUpButton from "@/components/common/PowerUpButton/PowerUpButton";
import { PublicGameConfig } from "../types";
import { Difficulty } from "@/server/logic/types";


type Props = {
    gameType: GameType.CROSSWORD | GameType.TRIVIA;
    topic: string;
    locale: string;
    difficulty: Difficulty;
    gameConfig: PublicGameConfig;
};



const formatTimerConfig = (
    gameConfig: Props["gameConfig"],
    t: ReturnType<typeof useTranslations>
) => {

    if (gameConfig.timer.mode === "countdown") {
        return `${t("countdown_label")} · ${gameConfig.timer.seconds}s`;
    }

    return t("timer_value");
};

const formatLanguage = (locale: string, t: ReturnType<typeof useTranslations>): string => {
    switch (locale) {
        case "en":
            return t("language_en");
        case "es":
            return t("language_es");
        default:
            return locale.toUpperCase();
    }
};

const PublicGameInfo = (props: Props) => {

    const t = useTranslations("Games.Public");

    const activePowerUps = props.gameConfig.powerUps.filter((powerUp) => powerUp.active);


    const getPowerUpDescription = (powerUpType: PowerUpType) => {

        switch (powerUpType) {
            case 'letter':
                return t('letter_description');
            case 'word':
                return t('word_description');
            case 'bomb':
                return t('bomb_description');
            case 'repeat':
                return t('repeat_description');
            case 'skip':
                return t('skip_description');
            default:
                return '';
        }

    }

    const getPowerUpLabel = (type: PowerUpType) => {
        switch (type) {
            case "bomb":
                return t("bomb_label");
            case "repeat":
                return t("repeat_label");
            case "skip":
                return t("skip_label");
            case "letter":
                return t("letter_label");
            case "word":
                return t("word_label");
            default:
                return type;
        }
    };



    const languageLabel = formatLanguage(props.locale, t,);


    const renderPowerUp = (type: PowerUpType) => {
        return (
            <div className={styles.value_column} key={type}>
                <div className={styles.value_row}>
                    <PowerUpButton type={type} viewMode={true} />
                    <p className={styles.secondary_label}><span className={styles.bold}>{getPowerUpLabel(type)}:</span> {getPowerUpDescription(type)}</p>
                </div>
            </div>
        )
    }

    console.log(props.gameConfig)

    return (
        <div className={styles.game_info}>

            <div className={styles.config_container}>
            

                <div className={styles.config_item_child}>
                    <div className={styles.config_item_with_label}>
                        <label className={styles.label}>
                            {t("topic_label")}
                        </label>
                        <p className={styles.value}>{props.topic}</p>
                    </div>
                </div>
                <span className={styles.divider} />

                <div className={styles.config_item_child}>
                    <div className={styles.config_item_with_label}>
                        <label className={styles.label}>
                            {t("difficulty_label")}
                        </label>
                        <DifficultyBadge difficulty={props.difficulty} />
                    </div>
                </div>
                <span className={styles.divider} />

                <div className={styles.config_item_child}>
                    <div className={styles.config_item_with_label}>
                        <label className={styles.label}>
                            {t("language_label")}
                        </label>
                        <p className={styles.value}>{languageLabel}</p>
                    </div>
                </div>

                {(props.gameConfig.timer.active && props.gameType === GameType.TRIVIA ) && <span className={styles.divider} />}


                {(props.gameConfig.timer.active && props.gameType === GameType.TRIVIA) && <div className={styles.config_item_child}>
                    <div className={styles.config_item_with_label}>
                        <label className={styles.label}>
                            {t("config_timer_label")}
                        </label>
                        <p className={styles.value}>{formatTimerConfig(props.gameConfig, t)}</p>
                    </div>
                </div>}

                {activePowerUps.length > 0 && <span className={styles.divider} />}


                {activePowerUps.length > 0 && <div className={styles.config_item_child}>
                    <label className={styles.label}>
                        {t("power_ups_label")}
                    </label>
                    <div className={styles.config_item_with_label}>
                        <div className={styles.power_ups_list}>
                            {activePowerUps.map((powerUp) => renderPowerUp(powerUp.type))}
                        </div>
                    </div>
                </div>}

            </div>

        </div>

    )
}

export default PublicGameInfo;
