import styles from './StartGameConfig.module.scss';
import Switch from "@/components/base/Switch/Switch";
import InputNumber from "@/components/base/InputNumber/InputNumber";
import { CheckMode, GameConfig, GameMode, GameType, PowerUpType, TimerMode } from "@/store/atoms/common";
import PowerUpButton from "../../../PowerUpButton/PowerUpButton";
import Select from "@/components/base/Select/Select";
import { useTranslations } from 'next-intl';
import DifficultyBadge from '@/components/common/DifficultyBadge/DifficultyBadge';
import { Difficulty } from '@/server/logic/types';
import Popover from '@/components/base/Popover/Popover';
import InfoIcon from '@/assets/icons/info.svg';
import { trackEvent } from '@/utils/mixpanel/mixpanel';
import { useUser } from '@/providers/UserProvider';

type Props = {
    gameType: GameType;
    gameConfig: GameConfig;
    difficulty?: Difficulty;
    language: string;
    gameMode: GameMode;
    isLoading: boolean;
    isStarting?: boolean;
    allowConfigWhileLoading?: boolean;
    onConfigChange: (config: GameConfig) => void;
}

const LanguageOptions = {
    "en": {
        label: "English",
        value: "en",
    },
    "es": {
        label: "Español",
        value: "es",
    }
}

const PowerUpsConfig = (props: {
    gameType: GameType;
    gameConfig: GameConfig;
    gameMode: GameMode;
    isLoading: boolean;
    onConfigChange: (config: GameConfig) => void;
}) => {
    const tPowerUps = useTranslations('Games.Trivia.PowerUps');
    const tCrosswordPowerUps = useTranslations('Games.Crossword.PowerUps');
    const t = useTranslations('Games.Common.StartGame');
    const { isAuthenticated } = useUser();

    const getPowerUpLabel = (powerUpType: PowerUpType) => {
        if (props.gameType === GameType.CROSSWORD || props.gameType === GameType.MINI_CROSSWORD) {
            switch (powerUpType) {
                case 'letter':
                    return tCrosswordPowerUps('letter_label');
                case 'word':
                    return tCrosswordPowerUps('word_label');
                default:
                    return '';
            }
        } else {
            switch (powerUpType) {
                case 'bomb':
                    return tPowerUps('bomb_label');
                case 'repeat':
                    return tPowerUps('repeat_label');
                case 'skip':
                    return tPowerUps('skip_label');
                default:
                    return '';
            }
        }
    }

    const getPowerUpDescription = (powerUpType: PowerUpType) => {
        if (props.gameType === GameType.CROSSWORD || props.gameType === GameType.MINI_CROSSWORD) {
            switch (powerUpType) {
                case 'letter':
                    return tCrosswordPowerUps('letter_description');
                case 'word':
                    return tCrosswordPowerUps('word_description');
            }
        } else {
            switch (powerUpType) {
                case 'bomb':
                    return tPowerUps('bomb_description');
                case 'repeat':
                    return tPowerUps('repeat_description');
                case 'skip':
                    return tPowerUps('skip_description');
                default:
                    return '';
            }
        }
    }

    const handlePowerUpsConfigChange = (powerUpType: PowerUpType, powerUpActive: boolean) => {
        const powerUps = props.gameConfig.powerUps.map((powerUp) =>
            powerUp.type === powerUpType ? { ...powerUp, active: powerUpActive } : powerUp
        );

        trackEvent({
            eventName: "ChangeGameConfig",
            gameType: props.gameType,
            isGuest: !isAuthenticated,
            mode: props.gameMode,
            config: powerUpType,
            value: powerUpActive,
        })

        props.onConfigChange({
            ...props.gameConfig,
            powerUps: powerUps,
        });
    }


    return (
        <div className={styles.config_container}>
            <div className={styles.config_item_parent}>
                <label className={styles.label}>{t('power_ups')}</label>

            </div>

            <span className={styles.divider} />

            <div>
                {props.gameConfig.powerUps.map((powerUp) => (
                    <div className={styles.config_item_child} key={powerUp.type}>
                        <Switch
                            key={powerUp.type}
                            label={getPowerUpLabel(powerUp.type)}
                            checked={powerUp.active}
                            labelPosition="left"
                            disabled={props.isLoading}
                            onChange={(active) => handlePowerUpsConfigChange(powerUp.type, active)}
                            icon={<PowerUpButton type={powerUp.type} viewMode={true} />}
                            tooltip={getPowerUpDescription(powerUp.type)}
                        />
                    </div>
                ))}
            </div>

        </div>
    )

}

const StartGameConfig = (props: Props) => {
    const t = useTranslations('Games.Common.StartGame');
    const { isAuthenticated } = useUser();
    const controlsDisabled = (props.isStarting ?? false) || (props.isLoading && !props.allowConfigWhileLoading);


    const handleTimerConfigChange = (timerActive: boolean, mode: "Countdown" | "Timer") => {
        trackEvent({
            eventName: "ChangeGameConfig",
            gameType: props.gameType,
            isGuest: !isAuthenticated,
            mode: props.gameMode,
            config: mode,
            value: timerActive,
        })
        props.onConfigChange({
            ...props.gameConfig,
            timer: {
                ...props.gameConfig.timer,
                active: timerActive,
            },
        });
    }

    const handleCountdownConfigChange = (seconds: number) => {
        trackEvent({
            eventName: "ChangeGameConfig",
            gameType: props.gameType,
            isGuest: !isAuthenticated,
            mode: props.gameMode,
            config: "Countdown",
            value: seconds,
        })
        props.onConfigChange({
            ...props.gameConfig,
            timer: {
                ...props.gameConfig.timer,
                mode: TimerMode.COUNTDOWN,
                seconds: seconds,
            },
        });
    }



    const handleCheckModeConfigChange = (checkMode: CheckMode) => {
        if (!('checkMode' in props.gameConfig)) return null;

        trackEvent({
            eventName: "ChangeGameConfig",
            gameType: props.gameType,
            isGuest: !isAuthenticated,
            mode: props.gameMode,
            config: "CheckMode",
            value: checkMode,
        })

        props.onConfigChange({
            ...props.gameConfig,
            checkMode,
        });
    }

    const renderAutoCheckConfig = () => {
        if (!('checkMode' in props.gameConfig)) return null;
        return (
            <div className={styles.config_item_child}>
                <div className={styles.config_item_with_label}>
                    <label className={styles.secondary_label}>
                        {t('check_mode_label')}
                        <Popover description={t("check_mode_description")}><InfoIcon width={14} height={14} /></Popover>
                    </label>
                    <Select
                        options={[{ label: t('auto_check_mode_label'), value: 'auto' }, { label: t('manual_check_mode_label'), value: 'manual' }]}
                        value={props.gameConfig.checkMode}
                        onValueChange={handleCheckModeConfigChange}
                        disabled={controlsDisabled}
                        config={{
                            align: 'end',
                        }}
                    />
                </div>
            </div>
        )
    }

    const renderTimerConfig = () => {
        switch (props.gameConfig.timer.mode) {
            case TimerMode.COUNTDOWN:
                return (
                    <>
                        <div className={styles.config_item_child}>
                            <Switch label={t('countdown')} checked={props.gameConfig.timer.active} labelPosition="left" disabled={controlsDisabled} onChange={(timerActive) => handleTimerConfigChange(timerActive, "Countdown")} />
                        </div>
                        {/* <span className={styles.divider} /> */}
                        <div className={styles.config_item_child}>
                            <InputNumber
                                label={t('seconds')}
                                maxValue={60}
                                minValue={5}
                                value={props.gameConfig.timer.seconds}
                                onChange={handleCountdownConfigChange}
                                disabled={controlsDisabled || !props.gameConfig.timer.active}
                            />
                        </div>
                    </>
                )
            case TimerMode.STOPWATCH:
                return (
                    <div className={styles.config_item_child}>
                        <Switch label={t('timer')} checked={props.gameConfig.timer.active} labelPosition="left" disabled={controlsDisabled} onChange={(timerActive) => handleTimerConfigChange(timerActive, "Timer")} />
                    </div>
                )
            default:
                return null;
        }
    }

    const renderPreferencesConfig = () => {
        return (
            <div className={styles.config_container}>
                <div className={styles.config_item_parent}>
                    <label className={styles.label}>{t('preferences_label')}</label>
                </div>

                <span className={styles.divider} />

                <div>
                    {renderTimerConfig()}
                    {renderAutoCheckConfig()}
                </div>

            </div>
        )
    }

    return (
        <div className={styles.gameConfig_section}>
            <div className={styles.config_read_only}>
                <div className={styles.config_read_only_item}>
                    <label className={styles.label}>{t('language_label')}</label>
                    <p className={styles.language_text}>{LanguageOptions[props.language as keyof typeof LanguageOptions].label}</p>
                </div>
                {props.difficulty && <div className={styles.config_read_only_item}>
                    <label className={styles.label}>{t('difficulty_label')}</label>
                    <DifficultyBadge difficulty={props.difficulty} />
                </div>}

            </div>
            {renderPreferencesConfig()}

            <PowerUpsConfig gameType={props.gameType} gameConfig={props.gameConfig} gameMode={props.gameMode} isLoading={controlsDisabled} onConfigChange={props.onConfigChange} />
        </div>
    )
}

export default StartGameConfig;
