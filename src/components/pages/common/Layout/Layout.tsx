'use client'

import Header from "@/components/common/Header/Header";
import styles from "./Layout.module.scss";
import Toast from "@/components/base/Toast/Toast";
import UserModal from "@/components/common/UserModal/UserModal";
import classNames from "classnames";
import { GameType } from "@/store/atoms/common";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useAtom } from "jotai";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import FeedbackModal from "@/components/common/FeedbackModal/FeedbackModal";

type Props = {
    children: React.ReactNode,
}

const Layout = (props: Props) => {
    const [uiData, setUiData] = useAtom(uiAtom);
    const pathname = usePathname();
    const locale = useLocale();
    const isHome = pathname === `/${locale}`;

    const wrapperClasses = classNames(styles.wrapper, {
        [styles.crossword_active]: uiData.gameActive === GameType.CROSSWORD,
        [styles.trivia_active]: uiData.gameActive === GameType.TRIVIA,
        [styles.mini_crossword_active]: uiData.gameActive === GameType.MINI_CROSSWORD,
    });

    const containerClasses = classNames(styles.container, {
        [styles.crossword_active]: uiData.gameActive === GameType.CROSSWORD,
        [styles.trivia_active]: uiData.gameActive === GameType.TRIVIA,
        [styles.mini_crossword_active]: uiData.gameActive === GameType.MINI_CROSSWORD,
    });


    return (
        <section className={wrapperClasses} >
            <div className={containerClasses}>
                {!uiData.isPlaying && <Header showNav={!isHome} gameType={uiData.gameActive || undefined} />}
                {props.children}
            </div>
            <Toast />
            <UserModal
                openModal={uiData.userModalOpen}
                onOpenChange={(open) => setUiData(prev => ({ ...prev, userModalOpen: open }))}
                openTab={uiData.userModalTab}
            />
            <FeedbackModal
                openModal={uiData.feedbackModalOpen}
                onOpenChange={(open) => setUiData(prev => ({ ...prev, feedbackModalOpen: open }))}
            />
        </section>
    )
}

export default Layout;