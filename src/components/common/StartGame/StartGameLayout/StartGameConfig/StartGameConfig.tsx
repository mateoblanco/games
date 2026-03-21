import styles from './StartGameConfig.module.scss';
import Switch from "@/components/base/Switch/Switch";
import InputNumber from "@/components/base/InputNumber/InputNumber";
import { CheckMode, GameConfig, GameType, PowerUpType, TimerMode } from "@/store/atoms/common";
import { useState } from "react";
import PowerUpButton from "../../../PowerUpButton/PowerUpButton";
import Select from "@/components/base/Select/Select";
import { useTranslations } from 'next-intl';
import DifficultyBadge from '@/components/common/DifficultyBadge/DifficultyBadge';
import { Difficulty } from '@/server/logic/types';
import Popover from '@/components/base/Popover/Popover';
import InfoIcon from '@/assets/icons/info.svg';

type Props = {
    gameType: GameType;
    gameConfig: GameConfig;
    difficulty?: Difficulty;
    language: string;
    onConfigChange: (config: GameConfig) => void;
}

const LanguageOptions={
    "en": {
        label: "English",
        value: "en",
    },
    "es": {
        label: "Español",
        value: "es",
    }
}

const StartGameConfig = (props: Props) => {
    const t = useTranslations('Games.Common.StartGame');
    const tPowerUps = useTranslations('Games.Trivia.PowerUps');
    const tCrosswordPowerUps = useTranslations('Games.Crossword.PowerUps');
    const [powerUpsActive, setPowerUpsActive] = useState(true);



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
        if (props.gameType === GameType.CROSSWORD) {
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

    const handlePowerUpsActiveChange = (powerUpsActive: boolean) => {
        if (powerUpsActive) {
            setPowerUpsActive(true)
            props.onConfigChange({
                ...props.gameConfig,
                powerUps: props.gameConfig.powerUps.map((powerUp) => ({ ...powerUp, active: true })),
            });
        } else {
            setPowerUpsActive(false)
            props.onConfigChange({
                ...props.gameConfig,
                powerUps: props.gameConfig.powerUps.map((powerUp) => ({ ...powerUp, active: false })),
            });
        }
    }


    const handleTimerConfigChange = (timerActive: boolean) => {
        props.onConfigChange({
            ...props.gameConfig,
            timer: {
                ...props.gameConfig.timer,
                active: timerActive,
            },
        });
    }

    const handleCountdownConfigChange = (seconds: number) => {
        props.onConfigChange({
            ...props.gameConfig,
            timer: {
                ...props.gameConfig.timer,
                mode: TimerMode.COUNTDOWN,
                seconds: seconds,
            },
        });
    }


    const handlePowerUpsConfigChange = (powerUpType: PowerUpType, powerUpActive: boolean) => {
        const powerUps = props.gameConfig.powerUps.map((powerUp) =>
            powerUp.type === powerUpType ? { ...powerUp, active: powerUpActive } : powerUp
        );
        props.onConfigChange({
            ...props.gameConfig,
            powerUps: powerUps,
        });
    }

    const handleCheckModeConfigChange = (checkMode: CheckMode) => {
        if (!('checkMode' in props.gameConfig)) return null;

        props.onConfigChange({
            ...props.gameConfig,
            checkMode,
        });
    }

    const renderAutoCheckConfig = () => {
        if (!('checkMode' in props.gameConfig)) return null;
        return (
            <div className={styles.config_item_parent}>
                <div className={styles.config_item_with_label}>
                    <label className={styles.label}>
                        {t('check_mode_label')}
                        <Popover icon={<InfoIcon width={14} height={14} />} description={t("check_mode_description")} />
                    </label>
                    <Select
                        options={[{ label: t('auto_check_mode_label'), value: 'auto' }, { label: t('manual_check_mode_label'), value: 'manual' }]}
                        value={props.gameConfig.checkMode}
                        onValueChange={handleCheckModeConfigChange}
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
                        <div className={styles.config_item_parent}>
                            <Switch label={t('countdown')} checked={props.gameConfig.timer.active} labelPosition="left" onChange={handleTimerConfigChange} />
                        </div>
                        {props.gameConfig.timer.active && <span className={styles.divider} />}
                        {props.gameConfig.timer.active && <div className={styles.config_item_child}>
                            <InputNumber label={t('seconds')} maxValue={60} minValue={5} value={props.gameConfig.timer.seconds} onChange={handleCountdownConfigChange} />
                        </div>}
                    </>
                )
            case TimerMode.STOPWATCH:
                return (
                    <div className={styles.config_item_parent}>
                        <Switch label={t('timer')} checked={props.gameConfig.timer.active} labelPosition="left" onChange={handleTimerConfigChange} />
                    </div>
                )
            default:
                return null;
        }
    }

    const renderPowerUpsConfig = () => {
        return (
            <>
                <div className={styles.config_item_parent}>
                    <Switch label={t('power_ups')} checked={powerUpsActive} labelPosition="left" onChange={handlePowerUpsActiveChange} />
                </div>
                {powerUpsActive && <span className={styles.divider} />}

                {powerUpsActive && <div >
                    {props.gameConfig.powerUps.map((powerUp) => (
                        <div className={styles.config_item_child} key={powerUp.type}>
                            <Switch
                                key={powerUp.type}
                                label={getPowerUpLabel(powerUp.type)}
                                checked={powerUp.active}
                                labelPosition="left"
                                onChange={(active) => handlePowerUpsConfigChange(powerUp.type, active)}
                                icon={<PowerUpButton type={powerUp.type} viewMode={true} />}
                                tooltip={getPowerUpDescription(powerUp.type)}
                            />
                        </div>
                    ))}
                </div>}
            </>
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
            <div className={styles.config_container}>
                {renderTimerConfig()}
            </div>
            {props.gameType === GameType.CROSSWORD && <div className={styles.config_container}>
                {renderAutoCheckConfig()}
            </div>}
            <div className={styles.config_container}>
                {renderPowerUpsConfig()}
            </div>
        </div>
    )
}

export default StartGameConfig;