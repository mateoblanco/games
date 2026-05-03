import { GameType } from "@/store/atoms/common";
import { useTranslations } from "next-intl";
import styles from "./LeaderBoard.module.scss";
import { LeaderboardEntry, PublicGameConfig } from "../types";
import FaceIcon from "@/assets/icons/face.svg";
import classNames from "classnames";
import TimeIcon from "@/assets/icons/time_insight.svg";
import ResultIcon from "@/assets/icons/result_insight.svg";
import PointsIcon from "@/assets/icons/points_insight.svg";
import Position_1_Icon from "@/assets/icons/leaderboard_1.svg";
import Position_2_Icon from "@/assets/icons/leaderboard_2.svg";
import Position_3_Icon from "@/assets/icons/leaderboard_3.svg";




type Props = {
  leaderboard: LeaderboardEntry[];
  gameType: GameType;
  gameConfig: PublicGameConfig;
  currentPlayerAttemptId?: string | null;
}

const formatDuration = (durationSec: number | null): string => {
  if (durationSec === null) {
    return "—";
  }

  const minutes = Math.floor(durationSec / 60);
  const seconds = durationSec % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

const LeaderBoard = (props: Props) => {
  const t = useTranslations("Games.Public");


  const tableHeaderClasses = classNames(styles.table_header, {
    [styles.four_columns]: props.gameType === GameType.TRIVIA || (!props.gameConfig.timer.active && props.gameType === GameType.CROSSWORD),
    [styles.five_columns]: props.gameConfig.timer.active && props.gameType === GameType.CROSSWORD,
  });

  const renderPosition = (position: number) => {
    if (position === 1) {
      return <Position_1_Icon width={18} height={18} />;
    } else if (position === 2) {
      return <Position_2_Icon width={18} height={18} />;
    } else if (position === 3) {
      return <Position_3_Icon width={18} height={18} />;
    }
    return position
  }

  return (
    <div className={styles.table}>
      <div className={tableHeaderClasses} key={"table_header"}>
        <p className={styles.position}/>
        <p className={styles.user_name_header}>{t("table_player")}</p>
        <ResultIcon width={18} height={18} />
        <PointsIcon width={18} height={18} /> 
        {props.gameType === GameType.CROSSWORD && props.gameConfig.timer.active &&<TimeIcon width={18} height={18} />}
      </div>

      {props.leaderboard.map((entry, index) => {
        const position = index + 1;
        const colorIndex = ((position - 1) % 10) + 1;
        const isCurrentPlayer = entry.id === props.currentPlayerAttemptId;
        const tableRowClasses = classNames(styles.table_row, {
          [styles.four_columns]: props.gameType === GameType.TRIVIA || (!props.gameConfig.timer.active && props.gameType === GameType.CROSSWORD),
          [styles.five_columns]: props.gameConfig.timer.active && props.gameType === GameType.CROSSWORD,
          [styles.current_player]: isCurrentPlayer,
        });

        return (
          <div className={tableRowClasses} key={entry.id}>
            <p className={styles.position}>{renderPosition(position)}</p>
            <div className={styles.user_name_container}>
              <span className={classNames(styles.avatar, styles[`color_${colorIndex}`])}>
                <FaceIcon width={14} height={14} />
              </span>
              <p className={styles.user_name}>{entry.playerDisplayName}</p>
              {entry.isGuest && <span className={styles.guest_badge}>{t("guest_badge")}</span>}
            </div>
            <p className={styles.value}> {entry.resultLabel ?? "—"}</p>
            <p className={styles.value}>{entry.powerUpsUsedCount>0 ? entry.powerUpsUsedCount : "—"}</p>
            {props.gameType === GameType.CROSSWORD && props.gameConfig.timer.active && <p className={styles.value}>{formatDuration(entry.durationSec)}</p>}
          </div>
        )
      })}
      
      
    </div>
  )
}

export default LeaderBoard;
