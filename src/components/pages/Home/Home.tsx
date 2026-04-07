
'use client';

import styles from "./Home.module.scss";
import { useEffect } from "react";
import { useSetEmptyData } from "@/store/atoms/setters";
import TriviaCard from "./Card/TriviaCard/TriviaCard";
import CrosswordCard from "./Card/CrosswordCard/CrosswordCard";
import MiniCrosswordCard from "./Card/MiniCrosswordCard/MiniCrosswordCard";
import { useSetAtom } from "jotai";
import { uiAtom } from "@/store/atoms/uiAtom";
import Heading from "./Heading/Heading";


const Home = () => {
  const setEmptyData = useSetEmptyData();
  const setUiData = useSetAtom(uiAtom);

  useEffect(() => {
    setEmptyData("all");
    setUiData(prev => ({ ...prev, gameActive: null, isPlaying: false }));
  }, [setEmptyData, setUiData]);

  return (
    <div className={styles.container}>
      <Heading/>
      <div className={styles.game_cards_container}>
        <CrosswordCard cardIndex={0} />
        <TriviaCard cardIndex={1} />
        <MiniCrosswordCard cardIndex={2} />
      </div>
    </div>
  )
}

export default Home
