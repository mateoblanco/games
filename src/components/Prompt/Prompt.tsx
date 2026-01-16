import { gameAtom } from "@/store/atoms/gameAtom";
import { useAtom, useAtomValue } from "jotai";
import styles from "./Prompt.module.scss";
import TextArea from "./TextArea/TextArea";

type Props = {
    onGenerate: () => Promise<void>;
}

const Prompt = (props: Props) => {
    const gameData = useAtomValue(gameAtom);

    return (
        <div className={styles.container}>
            <h1 className={styles.heading}>What’s the topic of your crossword?</h1>
            <TextArea onGenerate={props.onGenerate} placeholder="Choose any topic" />
            {gameData.error && <span style={{ color: 'red' }}>{gameData.error}</span>}
        </div>
    )
};

export default Prompt;