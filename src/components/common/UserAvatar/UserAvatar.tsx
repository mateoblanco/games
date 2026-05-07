import FaceIcon from "@/assets/icons/face.svg";
import { GameType } from "@/store/atoms/common";
import classNames from "classnames";
import styles from "./UserAvatar.module.scss";

type Props = {
    gameType?: GameType;
}

const UserAvatar = (props: Props) => {
    return (
        <div className={classNames(styles.user_avatar, {
            [styles.crossword]: props.gameType === GameType.CROSSWORD,
            [styles.trivia]: props.gameType === GameType.TRIVIA,
            [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
        })}>
            <FaceIcon width={16} height={16} />
        </div>
    )
}

export default UserAvatar;
