
'use client';

import styles from "./Home.module.scss";
import { useTranslations } from "next-intl";
import Layout from "../common/Layout/Layout";
import { useEffect } from "react";
import { useSetEmptyData } from "@/store/atoms/setters";
import TriviaCard from "./Card/TriviaCard/TriviaCard";
import CrosswordCard from "./Card/CrosswordCard/CrosswordCard";
import MiniCrosswordCard from "./Card/MiniCrosswordCard/MiniCrosswordCard";
import { useAtom } from "jotai";
import { uiAtom } from "@/store/atoms/uiAtom";


const Home = () => {
  const t = useTranslations('Home');
  const setEmptyData = useSetEmptyData();
  const [uiData, setUiData] = useAtom(uiAtom);

  useEffect(() => {
    setEmptyData("all");
    setUiData(prev => ({ ...prev, gameActive: null, isPlaying: false }));
  }, []);

  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>
        {/* TODO animacion colores */}
        {/* Cuando clickeas pausa pasan cosas? */}
        {t('heading')}
      </h1>

      <div className={styles.game_cards_container}>
        <CrosswordCard />
        <TriviaCard />
        <MiniCrosswordCard />


      </div>
    </div>
  )
}

export default Home
