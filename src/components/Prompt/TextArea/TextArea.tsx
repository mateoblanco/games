import { Input } from '@base-ui/react/input';
import styles from './TextArea.module.scss';
import Button from '@/components/Button/Button';
import { useAtom } from 'jotai';
import { gameAtom } from '@/store/atoms/gameAtom';
import { Field } from '@base-ui/react/field';
import { Form } from '@base-ui/react/form';

type Props = {
    onGenerate: () => void,
    placeholder: string,
}

const TextArea = (props: Props) => {
    const [gameData, setGameData] = useAtom(gameAtom);

    return (
        <Form
            className={styles.container}
            // errors={errors}
            onSubmit={async (event) => {
                event.preventDefault();
                props.onGenerate();
            }}
        >
            <Field.Root name="topic" className={styles.field}>
                <Field.Control
                    type="text"
                    aria-label='topic'
                    spellCheck={false}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    placeholder={props.placeholder}
                    className={styles.input}
                    value={gameData.topic}
                    onChange={(e) => setGameData({ ...gameData, topic: e.target.value })}
                />
            </Field.Root>

            <Button type='submit' label="Create" />
        </Form>

    )
}

export default TextArea;