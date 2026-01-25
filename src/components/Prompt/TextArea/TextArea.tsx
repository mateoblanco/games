import styles from './TextArea.module.scss';
import Button from '@/components/base/Button/Button';
import { useAtom } from 'jotai';
import { gameAtom, GameType } from '@/store/atoms/gameAtom';
import { Field, } from '@base-ui/react/field';
import { Form } from '@base-ui/react/form';
import { useTranslations } from 'next-intl';
import ArrowRightIcon from '@/assets/icons/arrow_right.svg';
import { FormEvent, useEffect, useRef, useState, } from 'react';
import { Select } from '@base-ui/react/select';

type Props = {
    onGenerateThemedCrossword: () => void,
    onGenerateThemedTrivia: () => void,
}


const gameOptions = [
    { label: 'Crossword', value: GameType.CROSSWORD },
    { label: 'Trivia', value: GameType.TRIVIA },
];

const TextArea = (props: Props) => {
    const [gameData, setGameData] = useAtom(gameAtom);
    const t = useTranslations('Prompt');
    const [isFocused, setIsFocused] = useState(false);
    const [selectedGameType, setSelectedGameType] = useState<GameType>(GameType.CROSSWORD);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);


    const resizeTextarea = (element: HTMLTextAreaElement | null) => {
        if (!element) return;
        element.style.height = '0px';
        element.style.height = `${Math.max(element.scrollHeight, 37)}px`;
    }

    useEffect(() => {
        resizeTextarea(textareaRef.current);
    }, [gameData.topic]);

    const handleSelectChange = (value: GameType) => {
        setSelectedGameType(value);
    }

    const handleGenerate = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!gameData.topic) return;

        if (selectedGameType === GameType.CROSSWORD) {
            props.onGenerateThemedCrossword();
        } else if (selectedGameType === GameType.TRIVIA) {
            props.onGenerateThemedTrivia();
        }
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



    return (
        <Form
            className={styles.container}
            onSubmit={handleGenerate}
        >
            <Field.Root name="topic" className={styles.field_textarea} onFocus={handleFocus} onBlur={handleBlur}>
                <textarea
                    autoFocus={true}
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
                <Field.Root className={styles.field_select} >
                    <Select.Root items={gameOptions} value={selectedGameType} onValueChange={(value) => handleSelectChange(value!)}>
                        <Select.Trigger className={styles.Select}>
                            <Select.Value className={styles.Value} />
                            <Select.Icon className={styles.SelectIcon}>
                                <ChevronUpDownIcon />
                            </Select.Icon>
                        </Select.Trigger>
                        <Select.Portal>
                            <Select.Positioner
                                className={styles.Positioner}
                                align='start'
                                sideOffset={4}
                                alignItemWithTrigger={false}
                            >
                                <Select.Popup className={styles.Popup}>
                                    <Select.List className={styles.List}>
                                        {gameOptions.map(({ label, value }) => (
                                            <Select.Item key={label} value={value} className={styles.Item}>

                                                <Select.ItemText className={styles.ItemText}>{label}</Select.ItemText>
                                            </Select.Item>
                                        ))}
                                    </Select.List>
                                </Select.Popup>
                            </Select.Positioner>
                        </Select.Portal>
                    </Select.Root>
                </Field.Root>

                <div>
                    <div className={styles.mobile_button}>
                        <Button type='submit' disabled={!gameData.topic && isFocused} icon={<ArrowRightIcon />} variant="primary" />
                    </div>
                    <div className={styles.desktop_button}>
                        <Button type='submit' disabled={!gameData.topic && isFocused} label={t('trigger_label')} variant="primary" />
                    </div>
                </div>
            </div>
        </Form>

    )
}

export default TextArea;



function ChevronUpDownIcon(props: React.ComponentProps<'svg'>) {
    return (
        <svg
            width="8"
            height="12"
            viewBox="0 0 8 12"
            fill="none"
            stroke="currentcolor"
            strokeWidth="1.5"
            {...props}
        >
            <path d="M0.5 4.5L4 1.5L7.5 4.5" />
            <path d="M0.5 7.5L4 10.5L7.5 7.5" />
        </svg>
    );
}