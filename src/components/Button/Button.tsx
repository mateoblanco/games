import { Button as BaseButton } from '@base-ui/react/button';
import styles from './Button.module.scss';

type Props = {
    label: string,
    disabled?: boolean,
} & (
        {
            type: 'button'
            onClick: () => void,
        } | {
            type: 'submit'
            onClick?: never
        }
    )

const Button = (props: Props) => {
    return (
        <BaseButton
            type={props.type}
            className={styles.button}
            onClick={props.onClick}
            disabled={props.disabled}>
            {props.label}
        </BaseButton>
    )
}

export default Button;