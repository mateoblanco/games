import Crossword from "@/components/Crossword/Crossword"
import Prompt from "@/components/Prompt/Prompt"
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { useAtomValue } from "jotai";
import styles from "./Home.module.scss";
import classNames from "classnames";
import { useGamesMutations } from "@/hooks/useGamesMutations";
import Toast from "../base/Toast/Toast";
import { useDeviceType } from "@/hooks/useDeviceType";
import Trivia from "../Trivia/Trivia";
import { triviaAtom } from "@/store/atoms/triviaAtom";


const Home = () => {
  const gameData = useAtomValue(gameAtom);
  const crosswordData = useAtomValue(crosswordAtom);
  const triviaData = useAtomValue(triviaAtom);
  const { 
    crossword_themed_mutation, 
    crossword_daily_mutation, 
    trivia_themed_mutation, 
    trivia_daily_mutation,
    isLoading 
  } = useGamesMutations();
  const { isMobile } = useDeviceType();

  const handleGenerateThemedCrossword = async () => {
    if (gameData.topic) {
      await crossword_themed_mutation.mutateAsync({ topic: gameData.topic, isMobile: isMobile });
    }
  }

  const handleGenerateDailyCrossword = async () => {
    await crossword_daily_mutation.mutateAsync({ isMobile: isMobile });
  }

  const handleGenerateThemedTrivia = async () => {
    await trivia_themed_mutation.mutateAsync({ topic: gameData.topic });
  }

  const handleGenerateDailyTrivia = async () => {
    await trivia_daily_mutation.mutateAsync();
  }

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

        {promptShouldBeShown && <Prompt
          onGeneratThemedCrossword={handleGenerateThemedCrossword}
          onGenerateDailyCrossword={handleGenerateDailyCrossword}
          onGenerateThemedTrivia={handleGenerateThemedTrivia}
          onGenerateDailyTrivia={handleGenerateDailyTrivia}
        />}

        {renderActiveGame()}
      </div>
      <Toast />
    </section>
  )
}

export default Home
