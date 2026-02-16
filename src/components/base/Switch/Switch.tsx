import { Switch as BaseSwitch } from '@base-ui/react/switch';
import styles from './Switch.module.scss';

type Props = {
    label: string,
    checked: boolean,
    labelPosition: 'left' | 'right',
    onChange: (checked: boolean) => void,
    icon?:React.ReactNode,
}

export default function Switch(props: Props) {

    const renderLabel = ()=>{
        return(
            <div className={styles.label_container}>
                {props.icon && props.icon}
                {props.label}
            </div>
        )
    }
    return (
        <label className={styles.Label}>
            {props.labelPosition === 'left' && renderLabel()}
            <BaseSwitch.Root checked={props.checked} className={styles.Switch} onCheckedChange={props.onChange}>
                <BaseSwitch.Thumb className={styles.Thumb} />
            </BaseSwitch.Root>
            {props.labelPosition === 'right' && renderLabel()}
        </label>
    );
}