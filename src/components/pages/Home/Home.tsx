
'use client';

import { useAtom } from "jotai";
import styles from "./Home.module.scss";
import UserModal from "@/components/common/UserModal/UserModal";
import { uiAtom } from "@/store/atoms/uiAtom";
import Header from "@/components/common/Header/Header";
import Link from "next/link";
import classNames from "classnames";
import CrosswordHomeIcon from "@/assets/icons/crossword_home.svg";
import TriviaHomeIcon from "@/assets/icons/trivia_home.svg";
import GameIcon from "@/components/common/GameIcon/GameIcon";
import { GameType } from "@/store/atoms/common";
import { useLocale, useTranslations } from "next-intl";


const Home = () => {
  const [uiData, setUiData] = useAtom(uiAtom);
  const t = useTranslations('Games');
  const locale = useLocale();


  return (
    <section className={styles.wrapper} >
      <Header />
      <div className={styles.container}>

        <div className={styles.game_cards_container}>

          <Link href={`/${locale}/crossword`} className={classNames(styles.game_card, styles.crossword)}>
            <div className={styles.game_card_icon}>
              <CrosswordHomeIcon className={styles.desktop_icon}/>
              <div className={styles.mobile_icon}>
                <GameIcon gameType={GameType.CROSSWORD} size={60} withBackground={false} />
              </div>
            </div>
            <h1 className={styles.game_card_heading}>
              {t('Common.game_name_crossword')}
            </h1>
          </Link>
          <Link href={`/${locale}/trivia`} className={classNames(styles.game_card, styles.trivia)}>
            <div className={styles.game_card_icon}>
              <TriviaHomeIcon className={styles.desktop_icon}/>
              <div className={styles.mobile_icon}>
                <GameIcon gameType={GameType.TRIVIA} size={60} withBackground={false} />
              </div>
            </div>
            <h1 className={styles.game_card_heading}>
              {t('Common.game_name_trivia')}
            </h1>
          </Link>
        </div>
      </div>

      <UserModal
        openModal={uiData.userModalOpen}
        onOpenChange={(open) => setUiData(prev => ({ ...prev, userModalOpen: open }))}
        openTab={uiData.userModalTab}
      />
    </section>
  )
}

export default Home
