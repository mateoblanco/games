'use client'

import Header from "@/components/common/Header/Header";
import styles from "./AppLayout.module.scss";
import classNames from "classnames";
import { GameType } from "@/store/atoms/common";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useAtom, useAtomValue } from "jotai";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { triviaThemedAtom } from "@/store/atoms/triviaAtom";
import { crosswordThemedAtom } from "@/store/atoms/crosswordAtom";
import LoginInfoModal from "@/components/common/LoginInfoModal/LoginInfoModal";
import { useEffect } from "react";
import { useUser } from "@/providers/UserProvider";

const Toast = dynamic(() => import("@/components/base/Toast/Toast"), {
    ssr: false,
});

const UserModal = dynamic(() => import("@/components/common/UserModal/UserModal"), {
    ssr: false,
});

const FeedbackModal = dynamic(() => import("@/components/common/FeedbackModal/FeedbackModal"), {
    ssr: false,
});

type Props = {
    children: React.ReactNode,
}

const AppLayout = (props: Props) => {
    const [uiData, setUiData] = useAtom(uiAtom);
    const themedTriviaData = useAtomValue(triviaThemedAtom);
    const themedCrosswordData = useAtomValue(crosswordThemedAtom);
    const pathname = usePathname();
    const locale = useLocale();
    const isHome = pathname === `/${locale}/play`;
    const isTriviaRoute = pathname === `/${locale}/trivia`;
    const isCrosswordRoute = pathname === `/${locale}/crossword`;
    const { isAuthenticated, authLoaded } = useUser();

    const starterTriviaActive =
        Boolean(themedTriviaData.sessionId)
        && !themedTriviaData.preparedToken
        && themedTriviaData.questions.length > 0;

    const starterCrosswordActive =
        Boolean(themedCrosswordData.game.sessionId)
        && !themedCrosswordData.preparedToken
        && Boolean(themedCrosswordData.game.grid?.length)
        && themedCrosswordData.game.annotations.length > 0;

    const shouldHideHeader =
        uiData.isPlaying
        || (isTriviaRoute && starterTriviaActive)
        || (isCrosswordRoute && starterCrosswordActive);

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

    useEffect(() => {
        if (authLoaded && !isAuthenticated && uiData.gameActive && !uiData.isPublicGame && !uiData.loginInfoModal.alreadyOpened) {
            const timeoutId = window.setTimeout(() => {
                setUiData(prev => ({ ...prev, loginInfoModal: { open: true, alreadyOpened: true } }));
            }, 5000);

            return () => {
                window.clearTimeout(timeoutId);
            };
        }
    }, [authLoaded, isAuthenticated, uiData.gameActive, uiData.isPublicGame, setUiData, uiData.loginInfoModal.alreadyOpened])


    return (
        <section className={wrapperClasses} >
            <div className={containerClasses}>
                {!shouldHideHeader && <Header showNav={!isHome} gameType={uiData.gameActive || undefined} />}
                {props.children}
            </div>
            <Toast />
            {uiData.userModalOpen && (
                <UserModal
                    openModal={uiData.userModalOpen}
                    onOpenChange={(open) => setUiData(prev => ({ ...prev, userModalOpen: open }))}
                    openTab={uiData.userModalTab}
                />
            )}
            {uiData.feedbackModalOpen && (
                <FeedbackModal
                    openModal={uiData.feedbackModalOpen}
                    onOpenChange={(open) => setUiData(prev => ({ ...prev, feedbackModalOpen: open }))}
                />
            )}
            {uiData.loginInfoModal.open && uiData.gameActive && !uiData.isPublicGame && (
                <LoginInfoModal
                    openModal={uiData.loginInfoModal.open}
                    onOpenChange={(open) => setUiData(prev => ({ ...prev, loginInfoModal: { open: open, alreadyOpened: true } }))}
                    gameType={uiData.gameActive}
                />
            )}
        </section>
    )
}

export default AppLayout;
