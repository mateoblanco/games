'use client';

import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { useCallback, } from "react";
import CrosswordGrid from "./CrosswordGrid/CrosswordGrid";
import Clues from "./Clues/Clues";
import { useSetAtom } from "jotai";
import styles from "./Crossword.module.scss";
import Header from "./Header/Header";


const Crossword = () => {
  const setCrosswordData = useSetAtom(crosswordAtom);

  const handleReveal = useCallback(() => {
    setCrosswordData(prev => ({
      ...prev,
      revealed: !prev.revealed,
    }));
  }, [setCrosswordData]);

  return (
    <div className={styles.container}>
      <CrosswordGrid />
      <Clues />
    </div>
  );
};

export default Crossword;
