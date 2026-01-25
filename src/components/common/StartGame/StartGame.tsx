import Button from "@/components/base/Button/Button";
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { useAtomValue } from "jotai";
import styles from "./StartGame.module.scss";
import { useTranslations } from "next-intl";

type Props = {
    onStart: () => void;
    onCancel: () => void;
    gameType: GameType;
};

const StartGame = (props: Props) => {
    const gameData = useAtomValue(gameAtom);
    const t = useTranslations('Games.Common.StartGame');

    const gameName = props.gameType === GameType.CROSSWORD ? t('game_name_crossword') : t('game_name_trivia');
    const buttonVariant = props.gameType === GameType.CROSSWORD ? 'crossword' : 'trivia';

    return (
        <div className={styles.wrapper}>
            <div className={styles.container}>
                <p className={styles.game_name}>{gameName}</p>
                <div className={styles.game_container}>
                    <h2 className={styles.topic}>{gameData.topic}</h2>
                    <div className={styles.actions}>
                        <Button type="button" label={t('cancel_label')} onClick={props.onCancel} variant="secondary" />
                        <Button type="button" label={t('play_label')} onClick={props.onStart} variant={buttonVariant} />
                    </div>
                </div>
            </div>
            <p className={styles.disclaimer}>{t('disclaimer')}</p>
        </div>
    );
};

export default StartGame;