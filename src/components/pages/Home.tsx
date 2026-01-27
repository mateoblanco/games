import Crossword from "@/components/Crossword/Crossword"
import Prompt from "@/components/Prompt/Prompt"
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { useAtomValue } from "jotai";
import styles from "./Home.module.scss";
import classNames from "classnames";
import Toast from "../base/Toast/Toast";
import Trivia from "../Trivia/Trivia";
import { triviaAtom } from "@/store/atoms/triviaAtom";
import { useGameQueries } from "@/providers/GameQueriesProvider";
import { useEffect } from "react";


const Home = () => {
  const gameData = useAtomValue(gameAtom);
  const crosswordData = useAtomValue(crosswordAtom);
  const triviaData = useAtomValue(triviaAtom);
  const {
    isLoading,
    onGenerateDailyCrossword,
    onGenerateThemedCrossword,
    onGenerateThemedTrivia,
    onGenerateDailyTrivia,
  } = useGameQueries();

useEffect(() => {
    if (gameData.activeGame === GameType.CROSSWORD && !crosswordData.grid && !crosswordData.itDailyCrossword) {
        onGenerateThemedCrossword();
    } else if (gameData.activeGame === GameType.CROSSWORD && !crosswordData.grid && crosswordData.itDailyCrossword) {
        onGenerateDailyCrossword();
    } else if (gameData.activeGame === GameType.TRIVIA && triviaData.questions.length === 0 && !triviaData.itDailyTrivia) {
        onGenerateThemedTrivia();
    } else if (gameData.activeGame === GameType.TRIVIA && triviaData.questions.length === 0 && triviaData.itDailyTrivia) {
        onGenerateDailyTrivia();
    }
}, [ gameData.activeGame,]);


  const wrapperClasses = classNames(styles.wrapper, {
    [styles.crossword_active]: gameData.activeGame === GameType.CROSSWORD,
    [styles.trivia_active]: gameData.activeGame === GameType.TRIVIA,
  });

  const containerClasses = classNames(styles.container, {
    [styles.crossword_active]: gameData.activeGame === GameType.CROSSWORD,
    [styles.trivia_active]: gameData.activeGame === GameType.TRIVIA,
  });

  const renderActiveGame = () => {
    switch (gameData.activeGame) {
      case GameType.CROSSWORD:
        return (
          <>
            {isLoading && <div>Loading crossword...</div>}
            {crosswordData.grid && <Crossword />}
          </>
        )
      case GameType.TRIVIA:
        return (
          <>
            {isLoading && <div>Loading trivia...</div>}
            {triviaData.questions.length > 0 && <Trivia />}
          </>
        )
      default:
        return null;
    }
  }


  const promptShouldBeShown = !isLoading && !crosswordData.grid && triviaData.questions.length === 0;

  return (
    <section className={wrapperClasses} >
      <div className={containerClasses}>

        {promptShouldBeShown && <Prompt />}

        {renderActiveGame()}
      </div>
      <Toast />
    </section>
  )
}

export default Home
