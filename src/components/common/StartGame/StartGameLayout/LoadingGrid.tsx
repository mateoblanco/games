import { GameType } from "@/store/atoms/common";
import classNames from "classnames";
import { memo } from "react";
import styles from "./StartGameLayout.module.scss";

const GRID_CELL_COUNT = 480;
const COLS = 20;
const TOP_RIGHT_INDEX = COLS - 1;
const BOTTOM_LEFT_INDEX = GRID_CELL_COUNT - COLS;
const BOTTOM_RIGHT_INDEX = GRID_CELL_COUNT - 1;

type Props = {
    gameType: GameType;
};

function LoadingGridComponent({ gameType }: Props) {
    return (
        <div className={styles.loading_grid}>
            {Array.from({ length: GRID_CELL_COUNT }).map((_, index) => (
                <div
                    key={index}
                    className={classNames(styles.loading_grid_item, {
                        [styles.crossword]: gameType === GameType.CROSSWORD,
                        [styles.trivia]: gameType === GameType.TRIVIA,
                        [styles.mini_crossword]: gameType === GameType.MINI_CROSSWORD,
                        [styles.loading_grid_item_top_left]: index === 0,
                        [styles.loading_grid_item_top_right]: index === TOP_RIGHT_INDEX,
                        [styles.loading_grid_item_bottom_left]: index === BOTTOM_LEFT_INDEX,
                        [styles.loading_grid_item_bottom_right]: index === BOTTOM_RIGHT_INDEX,
                    })}
                />
            ))}
        </div>
    );
}

const LoadingGrid = memo(LoadingGridComponent);
export default LoadingGrid;
