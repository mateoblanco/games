import styles from './TextArea.module.scss';
import Button from '@/components/base/Button/Button';
import { useAtom } from 'jotai';
import { gameAtom, GameType, } from '@/store/atoms/gameAtom';
import { Field, } from '@base-ui/react/field';
import { Form } from '@base-ui/react/form';
import { useTranslations } from 'next-intl';
import ArrowRightIcon from '@/assets/icons/arrow_right.svg';
import { FormEvent, useEffect, useRef, useState, } from 'react';
import ToggleGroup from '@/components/base/ToggleGroup/ToggleGroup';
import { Difficulty } from '@/app/api/_server/logic/types';
import classNames from 'classnames';


type Props = {
    onGenerate: () => void,
    gameType: GameType,
}

const MIN_HEIGHT_TEXTAREA = 57;



const TextArea = (props: Props) => {
    const [gameData, setGameData] = useAtom(gameAtom);
    const t = useTranslations('Prompt');
    const tGames = useTranslations('Games.Common');
    const [isFocused, setIsFocused] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);


    const resizeTextarea = (element: HTMLTextAreaElement | null) => {
        if (!element) return;
        element.style.height = '0px';
        element.style.height = `${Math.max(element.scrollHeight, MIN_HEIGHT_TEXTAREA)}px`;
    }

    useEffect(() => {
        resizeTextarea(textareaRef.current);
    }, [gameData.topic]);



    const handleGenerate = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!gameData.topic) return;

        props.onGenerate();
    }

    const handleFocus = () => {
        setIsFocused(true);
    }

    const handleBlur = () => {
        setIsFocused(false);
    }

    const handleTextareaKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key !== 'Enter' || event.shiftKey) return;
        event.preventDefault();
        event.currentTarget.form?.requestSubmit();
    }

    const handleDifficultyChange = (value: Difficulty) => {
        setGameData({ ...gameData, difficulty: value });
    }

    const containerClassName = classNames(styles.container, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    return (
        <Form
            className={containerClassName}
            onSubmit={handleGenerate}
        >
            <Field.Root name="topic" className={styles.field_textarea} onFocus={handleFocus} onBlur={handleBlur}>
                <textarea
                    ref={textareaRef}
                    name='topic'
                    aria-label='topic'
                    spellCheck={false}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    placeholder={t('placeholder')}
                    className={styles.textarea}
                    value={gameData.topic}
                    onInput={(e) => resizeTextarea(e.currentTarget)}
                    onKeyDown={handleTextareaKeyDown}
                    onChange={(e) => setGameData({ ...gameData, topic: e.target.value })}
                />
            </Field.Root>

            <div className={styles.actions}>
                <div className={styles.options}>
                    <ToggleGroup
                        value={gameData.difficulty}
                        onChange={(value) => handleDifficultyChange(value as Difficulty)}
                        options={[
                            { label: tGames('difficulty_easy'), value: Difficulty.EASY },
                            { label: tGames('difficulty_medium'), value: Difficulty.MEDIUM },
                            { label: tGames('difficulty_hard'), value: Difficulty.HARD },
                        ]} />
                </div>
                <div>
                    <div className={styles.mobile_button}>
                        <Button
                            type='submit'
                            disabled={!gameData.topic && isFocused}
                            icon={<ArrowRightIcon />}
                            variant={props.gameType} />
                    </div>
                    <div className={styles.desktop_button}>
                        <Button
                            type='submit'
                            disabled={!gameData.topic && isFocused}
                            label={t('trigger_label')}
                            variant={props.gameType} />
                    </div>
                </div>
            </div>
        </Form>

    )
}

export default TextArea;


