
'use client';

import styles from "./AppHome.module.scss";
import { useEffect } from "react";
import { useSetEmptyData } from "@/store/atoms/setters";
import TriviaCard from "./Card/TriviaCard/TriviaCard";
import CrosswordCard from "./Card/CrosswordCard/CrosswordCard";
import MiniCrosswordCard from "./Card/MiniCrosswordCard/MiniCrosswordCard";
import { useSetAtom } from "jotai";
import { uiAtom } from "@/store/atoms/uiAtom";
import Heading from "../common/Heading/Heading";
import { useTrackAccessEvent } from "@/hooks/useTrackAccessEvent";
import { useTranslations } from "next-intl";


const AppHome = () => {
  const t = useTranslations('Home');

  const setEmptyData = useSetEmptyData();
  const setUiData = useSetAtom(uiAtom);
  useTrackAccessEvent({ page: "Home" });

  useEffect(() => {
    setEmptyData("all");
    setUiData(prev => ({ ...prev, gameActive: null, isPublicGame: false, isPlaying: false }));
  }, [setEmptyData, setUiData]);

  return (
    <div className={styles.container}>
      <Heading heading={t('heading')} subtitle={t('subtitle')} size="medium" />
      <div className={styles.game_cards_container}>
        <CrosswordCard cardIndex={0} />
        <TriviaCard cardIndex={1} />
        <MiniCrosswordCard cardIndex={2} />
      </div>
    </div>
  )
}

export default AppHome
