import Link from "next/link";
import styles from "./CardBase.module.scss";
import { GameType } from "@/store/atoms/common";
import classNames from "classnames";
import { useSetAtom } from "jotai";
import { uiAtom } from "@/store/atoms/uiAtom";

type Props = {
    children: React.ReactNode;
    gameType: GameType;
    href: string;
    label:string,
    description:string,
}

const CardBase = (props: Props) => {
    const setUiData= useSetAtom(uiAtom);


    const handleMouseEnter = () => {
        setUiData(prev => ({ ...prev, gameActive: props.gameType }));
        
    }
    const handleMouseLeave = () => {
        setUiData(prev => ({ ...prev, gameActive: null }));
    }

    const cardClassName = classNames(styles.card, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });

    const gameNameClassName = classNames(styles.game_name, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });

    const gameIconClassName = classNames(styles.game_icon, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });

    return (
        <Link href={props.href} className={cardClassName} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
            <div className={styles.container}>
                <div className={gameIconClassName}>
                    {props.children}
                </div>
                <div className={gameNameClassName}>
                    <h2 className={styles.game_name_title}>{props.label}</h2>
                    <p className={styles.game_name_description}>{props.description}</p>
                </div>
            </div>

        </Link>
    )
}

export default CardBase