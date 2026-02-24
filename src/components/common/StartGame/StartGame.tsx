import Button from "@/components/base/Button/Button";
import { GameType } from "@/store/atoms/common";
import { useAtomValue } from "jotai";
import styles from "./StartGame.module.scss";
import { useTranslations } from "next-intl";
import Switch from "@/components/base/Switch/Switch";
import InputNumber from "@/components/base/InputNumber/InputNumber";
import { CheckMode, GameConfig, PowerUpType, TimerMode } from "@/store/atoms/common";
import { useState } from "react";
import classNames from "classnames";
import Loading from "./Loading/Loading";
import GameTypeBadge from "../GameType/GameTypeBadge";
import PowerUpButton from "../PowerUpButton/PowerUpButton";
import Select from "@/components/base/Select/Select";
import { Difficulty } from "@/app/api/_server/logic/types";
import React from "react";

type Props = {
    onStart: () => void;
    onCancel: () => void;
    gameType: GameType;
    isLoading: boolean;
    gameConfig: GameConfig;
    onConfigChange: (config: GameConfig) => void;
    difficulty: Difficulty;
    topic: string;
};

const StartGame = (props: Props) => {
    const t = useTranslations('Games.Common.StartGame');
    const tPowerUps = useTranslations('Games.Trivia.PowerUps');
    const tCrosswordPowerUps = useTranslations('Games.Crossword.PowerUps');

    const buttonVariant = props.gameType === GameType.CROSSWORD ? GameType.CROSSWORD : GameType.TRIVIA;
    const [powerUpsActive, setPowerUpsActive] = useState(true);




    const getPowerUpLabel = (powerUpType: PowerUpType) => {
        if (props.gameType === GameType.CROSSWORD) {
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
                    <label className={styles.label}>{t('check_mode_label')}</label>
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
                        <span className={styles.divider} />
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
                <span className={styles.divider} />

                {powerUpsActive && <div >
                    {props.gameConfig.powerUps.map((powerUp, index) => (
                        <div className={styles.config_item_child} key={powerUp.type}>
                            <Switch
                                key={powerUp.type}
                                label={getPowerUpLabel(powerUp.type)}
                                checked={powerUp.active}
                                labelPosition="left"
                                onChange={(active) => handlePowerUpsConfigChange(powerUp.type, active)}
                                icon={<PowerUpButton type={powerUp.type} viewMode={true} />}
                            />
                            <p className={styles.power_up_description}>{getPowerUpDescription(powerUp.type)}</p>
                            {index < props.gameConfig.powerUps.length - 1 && <span className={styles.divider} />}
                        </div>
                    ))}
                </div>}
            </>
        )
    }

    const containerClassName = classNames(styles.container, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });
    const topicClassName = classNames(styles.topic, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    return (
        <div className={styles.wrapper}>
            <div className={containerClassName}>
                <div className={styles.game_container}>
                    <div className={styles.game_header}>
                        <GameTypeBadge gameType={props.gameType} difficulty={props.difficulty} />
                        <h2 className={topicClassName}>{props.topic}</h2>
                    </div>
                    <div className={styles.gameConfig_section}>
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
                </div>

                <div className={styles.actions_section}>
                    {props.isLoading && <Loading key={props.gameType} gameType={props.gameType} />}
                    {!props.isLoading && <>
                        <Button type="button" label={t('play_label')} onClick={props.onStart} variant={buttonVariant} disabled={props.isLoading} fullWidth={true} />
                        <Button type="button" label={t('cancel_label')} onClick={props.onCancel} variant="secondary" disabled={props.isLoading} fullWidth={true} />
                    </>}
                </div>
            </div>
            <p className={styles.disclaimer}>{t('disclaimer')}</p>
        </div>
    );

}

export default StartGame