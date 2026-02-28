import Header from "@/components/common/Header/Header";
import styles from "./Layout.module.scss";
import Toast from "@/components/base/Toast/Toast";
import UserModal from "@/components/common/UserModal/UserModal";
import classNames from "classnames";
import { GameType } from "@/store/atoms/common";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useAtom } from "jotai";

type Props = {
    children: React.ReactNode,
    gameType?: GameType,
    isPlaying?: boolean,
    showNav?: boolean;
}

const Layout = (props: Props) => {
    const [uiData, setUiData] = useAtom(uiAtom);

    const wrapperClasses = classNames(styles.wrapper, {
        [styles.crossword_active]: props.gameType === GameType.CROSSWORD,
        [styles.trivia_active]: props.gameType === GameType.TRIVIA,
    });

    const containerClasses = classNames(styles.container, {
        [styles.crossword_active]: props.gameType === GameType.CROSSWORD,
        [styles.trivia_active]: props.gameType === GameType.TRIVIA,
    });

    return (
        <>
            <section className={wrapperClasses} >
                <div className={containerClasses}>
                    {!props.isPlaying && <Header showNav={props.showNav} />}
                    {props.children}
                </div>
                <Toast />
                <UserModal
                    openModal={uiData.userModalOpen}
                    onOpenChange={(open) => setUiData(prev => ({ ...prev, userModalOpen: open }))}
                    openTab={uiData.userModalTab}
                />
            </section>
        </>
    )
}

export default Layout;