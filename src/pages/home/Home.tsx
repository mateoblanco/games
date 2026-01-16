'use client';

import Crossword from "@/components/Crossword/Crossword"
import Prompt from "@/components/Prompt/Prompt"
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { useAtom } from "jotai";
import { Annotation } from "@/store/types";
import styles from "./Home.module.scss";
import classNames from "classnames";
import { useEffect } from "react";
import Header from "@/components/Crossword/Header/Header";


type CrosswordResponse = {
  grid: string[];
  annotations: Annotation[];
};

//TODO usar tanstak query

const Home = () => {
  const [gameData, setGameData] = useAtom(gameAtom);
  const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);

  const fetchCrossword = async () => {
    setGameData({ ...gameData, isLoading: true, error: "",activeGame: GameType.CROSSWORD });
    try {
      const response = await fetch('/api/crossword', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: gameData.topic }),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data: CrosswordResponse = await response.json();
      setCrosswordData({ ...crosswordData, grid: data.grid, annotations: data.annotations });
    } catch (err) {
      setGameData({ ...gameData, error: err instanceof Error ? err.message : 'Unknown error' });
      setCrosswordData({ ...crosswordData, grid: null, annotations: [] });
    } finally {
      setGameData({ ...gameData, isLoading: false, activeGame: GameType.CROSSWORD });
    }
  };

  const wrapperClasses = classNames(styles.wrapper, {
    [styles.crossword_active]: gameData.activeGame === GameType.CROSSWORD,
  });

  const containerClasses = classNames(styles.container, {
    [styles.crossword_active]: gameData.activeGame === GameType.CROSSWORD,
  });

  return (
    <section className={wrapperClasses} >
      <div className={containerClasses}>

        {!gameData.isLoading && !crosswordData.grid && <Prompt
          onGenerate={fetchCrossword}
        />}

        {gameData.isLoading && <div>Loading crossword...</div>}

        {crosswordData.grid && <>
        <Header />
        <Crossword />
        </>}
      </div>
    </section>
  );
};

export default Home;