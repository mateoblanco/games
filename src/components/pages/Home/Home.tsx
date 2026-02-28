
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
import Layout from "../common/Layout/Layout";


const Home = () => {
  const t = useTranslations('Games');
  const locale = useLocale();


  return (
    <Layout>
      <div className={styles.container}>
        <h1 className={styles.heading}>
          {/* TODO animacion colores */}
          {/* Cuando clickeas pausa pasan cosas? */}
          Pick a game, take a pausa
        </h1>

        <div className={styles.game_cards_container}>

          <Link href={`/${locale}/crossword`} className={classNames(styles.game_card, styles.crossword)}>
            <div className={styles.game_card_icon}>
              {/* <CrosswordHomeIcon className={styles.desktop_icon}/>
              <div className={styles.mobile_icon}>
                <GameIcon gameType={GameType.CROSSWORD} size={60} withBackground={false} />
              </div> */}
            </div>
            <p>Daily crossword</p>
            <p>Themed crossword</p>
            <h2 className={styles.game_card_heading}>
              {t('Common.game_name_crossword')}
            </h2>
          </Link>
          
          <Link href={`/${locale}/trivia`} className={classNames(styles.game_card, styles.trivia)}>
            <div className={styles.game_card_icon}>
              {/* <TriviaHomeIcon className={styles.desktop_icon}/>
              <div className={styles.mobile_icon}>
                <GameIcon gameType={GameType.TRIVIA} size={60} withBackground={false} />
              </div> */}
            </div>
            <p>Daily trivia</p>
            <p>Themed trivia</p>
            <h2 className={styles.game_card_heading}>
              {t('Common.game_name_trivia')}
            </h2>
          </Link>

          <Link href={`/${locale}/mini`} className={classNames(styles.game_card, styles.mini_crossword)}>
            <div className={styles.game_card_icon}>
              {/* <TriviaHomeIcon className={styles.desktop_icon}/>
              <div className={styles.mobile_icon}>
                <GameIcon gameType={GameType.TRIVIA} size={60} withBackground={false} />
              </div> */}
            </div>
            <p>Daily mini </p>
              <h2 className={styles.game_card_heading}>
              {t('Common.game_name_mini_crossword')}
            </h2>
          </Link>
        </div>
      </div>

      </Layout>
  )
}

export default Home
