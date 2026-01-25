import styles from "./ClueList.module.scss";
import ArrowDownIcon from "@/assets/icons/arrow_down.svg";
import ArrowRightIcon from "@/assets/icons/arrow_right.svg";
import { MEDIA_QUERY_CLUES_BREAKPOINT } from "../../constants";
import { useTranslations } from "next-intl";
import { ScrollArea } from '@base-ui/react/scroll-area';

type Props = {
    acrossClues: React.ReactNode;
    downClues: React.ReactNode;
    crosswordHeight: number;
}

const ClueList = (props: Props) => {
    const t = useTranslations('Games.Crossword.Clues');




    return (
        <div className={styles.clues_large_container_list}
            style={{
                '--media-query-clues-breakpoint': `${MEDIA_QUERY_CLUES_BREAKPOINT}px`
            } as React.CSSProperties}
        >
            <ScrollArea.Root className={styles.ScrollArea} style={{
                "--crossword-height": `${props.crosswordHeight}px`,
            } as React.CSSProperties}>
                <ScrollArea.Viewport className={styles.Viewport}>
                    <ScrollArea.Content className={styles.Content}>
                        <h3 className={styles.heading_sticky}>
                            <ArrowRightIcon className={styles.heading_icon} />
                            {t('across_heading')}
                        </h3>
                        {props.acrossClues}
                    </ScrollArea.Content>
                </ScrollArea.Viewport>
                <ScrollArea.Scrollbar className={styles.Scrollbar}>
                    <ScrollArea.Thumb className={styles.Thumb} />
                </ScrollArea.Scrollbar>
            </ScrollArea.Root>

            <ScrollArea.Root className={styles.ScrollArea} style={{
                "--crossword-height": `${props.crosswordHeight}px`,
            } as React.CSSProperties}>
                <ScrollArea.Viewport className={styles.Viewport}>
                    <ScrollArea.Content className={styles.Content}>
                        <h3 className={styles.heading_sticky}>
                            <ArrowDownIcon className={styles.heading_icon} />
                            {t('down_heading')}
                        </h3>
                        {props.downClues}
                    </ScrollArea.Content>
                </ScrollArea.Viewport>
                <ScrollArea.Scrollbar className={styles.Scrollbar}>
                    <ScrollArea.Thumb className={styles.Thumb} />
                </ScrollArea.Scrollbar>
            </ScrollArea.Root>
        </div>
    )
}

export default ClueList;