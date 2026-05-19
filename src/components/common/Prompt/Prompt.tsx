import styles from './Prompt.module.scss';
import Button from '@/components/base/Button/Button';
import { canGuestAccessGameMode } from '@/config/games';
import { GameType } from '@/store/atoms/common';
import { Field, } from '@base-ui/react/field';
import { Form } from '@base-ui/react/form';
import { useLocale, useTranslations } from 'next-intl';
import ArrowRightIcon from '@/assets/icons/arrow_right.svg';
import { FormEvent, useEffect, useRef, } from 'react';
import ToggleGroup from '@/components/base/ToggleGroup/ToggleGroup';
import { Difficulty } from '@/server/logic/types';
import classNames from 'classnames';
import useAnimatedPlaceholder from './useAnimatedPlaceholder';
import Select from '@/components/base/Select/Select';
import WorldIcon from '@/assets/icons/world.svg';
import { useDeviceType } from '@/hooks/useDeviceType';
import { motion } from 'motion/react';
import { useUser } from '@/providers/UserProvider';
import { trackEvent } from '@/utils/mixpanel/mixpanel';
import RandomTopicButton from './RandomTopicButton';
import { getLanguageOptions } from '@/lib/languageOptions';

const FormComponent = motion.create(Form);
const FieldComponent = motion.create(Field.Root);


type Props = {
    gameType: GameType,
    topic: string,
    difficulty: Difficulty,
    language: string,
    exploreTopics: string[],
    isFocused?: boolean,
    setIsFocused?: (isFocused: boolean) => void,
    onGenerate: () => void,
    onSetLanguage: (language: string) => void,
    onSetTopic: (topic: string) => void,
    onSetDifficulty: (difficulty: Difficulty) => void,
    heading: string,

}

const MIN_HEIGHT_TEXTAREA = 57;
const TextArea = (props: Props) => {
    const t = useTranslations('Prompt');
    const tGames = useTranslations('Games.Common');
    const locale = useLocale();
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const placeholder = useAnimatedPlaceholder({ topics: props.exploreTopics, showPlaceholder: true });
    const { isMobile } = useDeviceType();
    const user = useUser();
    const guestCanGenerate = canGuestAccessGameMode(props.gameType, "themed");
    const requiresAuthForCurrentPrompt = !guestCanGenerate;
    const isAccessBlocked = requiresAuthForCurrentPrompt && !user.isAuthenticated;
    const themedQuota = props.gameType === GameType.CROSSWORD
        ? user.themedGenerationLimits.crossword
        : user.themedGenerationLimits.trivia;
    const isPlanLimitBlocked = user.isAuthenticated
        && themedQuota.remaining !== null
        && themedQuota.remaining <= 0;
    const isGenerationBlocked = isAccessBlocked || isPlanLimitBlocked;
    const shouldUseThemedMessageLayout = isAccessBlocked || isPlanLimitBlocked;
    const themedQuotaSubtitle = themedQuota.remaining === null
        ? t('themed_quota_subtitle_unlimited')
        : t('themed_quota_subtitle', { remaining: themedQuota.remaining });
    const promptSubtitle = user.isAuthenticated
        ? themedQuotaSubtitle
        : t('guest_themed_trial_subtitle');

    const resizeTextarea = (element: HTMLTextAreaElement | null) => {
        if (!element) return;
        element.style.height = '0px';
        element.style.height = `${Math.max(element.scrollHeight, MIN_HEIGHT_TEXTAREA)}px`;
    }

    useEffect(() => {
        resizeTextarea(textareaRef.current);
    }, [props.topic]);



    const handleGenerate = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!props.topic) return;

        trackEvent({
            eventName: "ClickCreateGame",
            gameType: props.gameType,
            isGuest: !user.isAuthenticated,
            mode: "themed",
            topic: props.topic,
            difficulty: props.difficulty,
            language: props.language,
        })

        props.onGenerate();
    }

    const handleFocus = () => {
        trackEvent({
            eventName: "FocusPrompt",
            gameType: props.gameType,
            isGuest: !user.isAuthenticated,
            mode: "themed",
        })
        props.setIsFocused?.(true);
    }

    const handleBlur = () => {
        props.setIsFocused?.(false);
    }

    const handleTextareaKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key !== 'Enter' || event.shiftKey) return;
        event.preventDefault();
        event.currentTarget.form?.requestSubmit();
    }

    const handleDifficultyChange = (value: Difficulty) => {
        props.onSetDifficulty(value);
        trackEvent({
            eventName: "ChangeDifficulty",
            gameType: props.gameType,
            isGuest: !user.isAuthenticated,
            mode: "themed",
            difficulty: value,
        })
    }

    const containerClassName = classNames(styles.container, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    const containerLayoutId = shouldUseThemedMessageLayout ? 'guest-themed-message' : 'prompt-to-start-game';
    const containerInnerLayoutId = shouldUseThemedMessageLayout ? 'guest-themed-message-inner' : 'prompt-to-start-game-inner';
    const languageOptions = getLanguageOptions(locale);

    const difficultyOptions = [
        { label: tGames('difficulty_easy'), value: Difficulty.EASY },
        { label: tGames('difficulty_medium'), value: Difficulty.MEDIUM },
        { label: tGames('difficulty_hard'), value: Difficulty.HARD },
    ];



    return (
        <>
            <motion.div className={styles.heading_container}
                initial={{
                    opacity: 0,
                    y: 20,
                }}
                animate={{
                    opacity: 1,
                    y: 0,
                }}
                exit={{
                    opacity: 0,
                    y: 20,
                }}
                transition={{
                    delay: 0.1,
                }}
            >
                <h1 className={styles.heading}>{props.heading}</h1>
                <p className={styles.subtitle}>{promptSubtitle}</p>
            </motion.div>

            <FormComponent
                className={containerClassName}
                onSubmit={handleGenerate}
                layoutId={containerLayoutId}
                style={({
                    borderRadius: 24,
                } as React.CSSProperties)}

            >
                <motion.div key="inner-container" className={styles.inner_container} layoutId={containerInnerLayoutId} style={{
                    borderRadius: 22,
                }} />
                <motion.div className={styles.content}
                    animate={{
                        opacity: 1,
                        filter: "blur(0px)",
                    }}
                    exit={{
                        opacity: 0,
                        filter: "blur(4px)",
                    }}
                    initial={{
                        opacity: 0,
                        filter: "blur(4px)",
                    }}
                    transition={{
                        delay: 0.2,
                    }}
                >

                    <FieldComponent key="topic-field" name="topic" className={styles.field_textarea} onFocus={handleFocus} onBlur={handleBlur}>
                        <motion.textarea

                            ref={textareaRef}
                            name='topic'
                            aria-label='topic'
                            spellCheck={false}
                            autoComplete="off"
                            autoCorrect="off"
                            autoCapitalize="off"
                            placeholder={placeholder}
                            className={styles.textarea}
                            value={props.topic}
                            onInput={(e) => resizeTextarea(e.currentTarget)}
                            onKeyDown={handleTextareaKeyDown}
                            onChange={(e) => {
                                props.onSetTopic(e.target.value);
                                trackEvent({
                                    eventName: "ChangePrompt",
                                    gameType: props.gameType,
                                    isGuest: !user.isAuthenticated,
                                    mode: "themed",
                                })
                            }}
                        />
                    </FieldComponent>

                    <motion.div
                        key="actions"
                        className={styles.actions}
                        style={{
                            transformOrigin: 'center',
                        } as React.CSSProperties}

                    >
                        <div className={styles.options}>
                            <div className={styles.hidden_on_desktop}>
                            <Select
                                options={difficultyOptions}
                                value={props.difficulty}
                                onValueChange={(value) => handleDifficultyChange(value as Difficulty)}
                                config={{
                                    align: 'start',
                                }}
                            />
                            </div>

                            <div className={styles.hidden_on_mobile}>

                            <ToggleGroup
                                value={props.difficulty}
                                onChange={(value) => handleDifficultyChange(value as Difficulty)}
                                options={difficultyOptions}
                                />
                                </div>

                           
                            <Select
                                options={languageOptions}
                                value={props.language}
                                onValueChange={(value) => {
                                    props.onSetLanguage(value);
                                    trackEvent({
                                        eventName: "ChangeGameLanguage",
                                        gameType: props.gameType,
                                        isGuest: !user.isAuthenticated,
                                        mode: "themed",
                                        language: value,
                                    })
                                }}
                                config={{
                                    icon: isMobile ? null : WorldIcon,
                                    align: 'start',
                                }}
                            />
                        </div>
                        <div className={styles.submit_actions}>
                            <div className={styles.random_topic_button}>

                                <RandomTopicButton
                                    language={props.language}
                                    currentTopic={props.topic}
                                    onSetTopic={(topic) => {
                                        props.onSetTopic(topic);
                                        trackEvent({
                                            eventName: "RandomTopicButton",
                                            gameType: props.gameType,
                                            isGuest: !user.isAuthenticated,
                                            mode: "themed",
                                        })
                                    }}
                                    ariaLabel={t('random_topic_label')}
                                />
                            </div>
                            <div className={styles.mobile_button}>
                                <Button
                                    type='submit'
                                    disabled={(!props.topic.trim() && (props.isFocused ?? false)) || isGenerationBlocked}
                                    icon={<ArrowRightIcon width={14} height={14} />}
                                    ariaLabel={t('trigger_label')}
                                    variant={props.gameType}
                                />
                            </div>
                            <div className={styles.desktop_button}>
                                <Button
                                    type='submit'
                                    disabled={(!props.topic.trim() && (props.isFocused ?? false)) || isGenerationBlocked}
                                    label={t('trigger_label')}
                                    variant={props.gameType} />
                            </div>
                        </div>
                    </motion.div>

                </motion.div>
            </FormComponent>
        </>


    )
}

export default TextArea;
