import Crossword from "@/components/Crossword/Crossword"
import Prompt from "@/components/Prompt/Prompt"
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { useAtom, useAtomValue } from "jotai";
import styles from "./Home.module.scss";
import classNames from "classnames";
import Toast from "../base/Toast/Toast";
import Trivia from "../Trivia/Trivia";
import { triviaAtom } from "@/store/atoms/triviaAtom";
import { useGameQueries } from "@/providers/GameQueriesProvider";
import { useEffect } from "react";
import UserModal from "../common/UserModal/UserModal";
import { uiAtom } from "@/store/atoms/uiAtom";


const Home = () => {
  const gameData = useAtomValue(gameAtom);
  const crosswordData = useAtomValue(crosswordAtom);
  const triviaData = useAtomValue(triviaAtom);
  const [uiData, setUiData] = useAtom(uiAtom);

  const {
    isLoading,
    onGenerateDailyCrossword,
    onGenerateThemedCrossword,
    onGenerateThemedTrivia,
    onGenerateDailyTrivia,
  } = useGameQueries();

  useEffect(() => {
    if (!isLoading && gameData.activeGame === GameType.CROSSWORD && !crosswordData.grid && !crosswordData.itDailyCrossword) {
      onGenerateThemedCrossword();
    } else if (!isLoading && gameData.activeGame === GameType.CROSSWORD && !crosswordData.grid && crosswordData.itDailyCrossword) {
      onGenerateDailyCrossword();
    } else if (!isLoading && gameData.activeGame === GameType.TRIVIA && triviaData.questions.length === 0 && !triviaData.itDailyTrivia) {
      onGenerateThemedTrivia();
    } else if (!isLoading && gameData.activeGame === GameType.TRIVIA && triviaData.questions.length === 0 && triviaData.itDailyTrivia) {
      onGenerateDailyTrivia();
    }
  }, [gameData.activeGame, isLoading]);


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
          <Crossword />
        )
      case GameType.TRIVIA:
        return (
          <Trivia />
        )
      default:
        return null;
    }
  }


  const promptShouldBeShown = !gameData.activeGame;

  return (
    <section className={wrapperClasses} >
      <div className={containerClasses}>

        {promptShouldBeShown && <Prompt />}

        {renderActiveGame()}
      </div>
      <Toast />
      <UserModal
        openModal={uiData.userModalOpen}
        onOpenChange={(open) => setUiData(prev => ({ ...prev, userModalOpen: open }))}
        openTab={uiData.userModalTab}
      />
    </section>
  )
}

export default Home
