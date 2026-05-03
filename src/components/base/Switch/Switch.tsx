import { Switch as BaseSwitch } from '@base-ui/react/switch';
import styles from './Switch.module.scss';
import Popover from '../Popover/Popover';
import InfoIcon from '@/assets/icons/info.svg';

type Props = {
    label: string,
    checked: boolean,
    labelPosition: 'left' | 'right',
    onChange: (checked: boolean) => void,
    icon?:React.ReactNode,
    tooltip?:string,
    disabled?: boolean,
}

export default function Switch(props: Props) {

    const renderLabel = ()=>{
        return(
            <div className={styles.label_container}>
                {props.icon && props.icon}
                {props.label}
                {props.tooltip && <Popover description={props.tooltip}><InfoIcon width={14} height={14} /></Popover>}
            </div>
        )
    }
    return (
        <label className={styles.Label}>
            {props.labelPosition === 'left' && renderLabel()}
            <BaseSwitch.Root checked={props.checked} className={styles.Switch} onCheckedChange={props.onChange} disabled={props.disabled}>
                <BaseSwitch.Thumb className={styles.Thumb} />
            </BaseSwitch.Root>
            {props.labelPosition === 'right' && renderLabel()}
        </label>
    );
}
