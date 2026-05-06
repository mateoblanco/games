import { Select as BaseSelect } from '@base-ui/react/select';
import ChevronDownIcon from '@/assets/icons/chevron_down_filled.svg';
import styles from './Select.module.scss';
import { Field } from '@base-ui/react/field';
import classNames from 'classnames';

type Option<T> = {
    label: string;
    value: T;
    icon?: React.ElementType;
}

type Props<T> = {
    options: Option<T>[];
    value: T;
    disabled?: boolean;
    config?: {
        icon?: React.ElementType;
        hideArrow?: boolean;
        borderNone?: boolean,
        align?: 'start' | 'end',
        hideValue?:boolean,
    }
    onValueChange: (value: T) => void;

}

const Select = <T,>(props: Props<T>) => {
    const { options, value, onValueChange, disabled } = props;

    const handleSelectChange = (value: T) => {
        onValueChange(value);
    }

    const renderIcon = (icon: React.ElementType) => {
        const Icon = icon as React.ElementType;
        return <Icon width={14} height={14} />;
    }
    const selectedOption = options.find((option) => option.value === value);
    const maxChars = options.length
        ? Math.max(...options.map((o) => o.label.length))
        : 0;
    const hasIcons = options.some((o) => o.icon) || Boolean(props.config?.icon);
    const extraPx = hasIcons ? 40 : 18; // gaps(8) + arrow(10) | + icon(14) + gaps(16)

    const selectClassName = classNames(styles.Select, {
        [styles.borderNone]: props.config?.borderNone,
    });

    return (
        <Field.Root className={styles.field_select}>
            <BaseSelect.Root items={options} value={props.value} onValueChange={(value) => handleSelectChange(value!)} disabled={disabled}>
                <BaseSelect.Trigger className={classNames(selectClassName, styles.triggerWithSizer)} disabled={disabled} aria-label="Language selector">
                    <span
                        className={styles.sizer}
                        aria-hidden
                        style={{ width: props.config?.hideValue ? '15px' : `calc(${maxChars+2}ch + ${extraPx}px)` }}
                    />
                    <span className={styles.triggerContent}>
                        <div className={styles.labelContainer}>

                        {(selectedOption && selectedOption.icon || props.config?.icon) && <BaseSelect.Icon className={styles.SelectIcon}>
                            {selectedOption && selectedOption.icon ? renderIcon(selectedOption.icon) : null}
                            {props.config?.icon && renderIcon(props.config.icon)}
                        </BaseSelect.Icon>}
                        {!props.config?.hideValue &&<BaseSelect.Value className={styles.Value} />}
                        </div>
                        {!props.config?.hideArrow && <BaseSelect.Icon className={styles.SelectIcon}>
                            <ChevronDownIcon width={10} height={10} />
                        </BaseSelect.Icon>}
                    </span>
                </BaseSelect.Trigger>
                <BaseSelect.Portal>
                    <BaseSelect.Positioner
                        className={styles.Positioner}
                        align={props.config?.align || 'start'}
                        sideOffset={4}
                        alignItemWithTrigger={false}
                    >
                        <BaseSelect.Popup className={styles.Popup}>
                            <BaseSelect.List className={styles.List}>
                                {options.map(({ label, value, icon }) => (
                                    <BaseSelect.Item key={label} value={value} className={styles.Item}>
                                        {icon && <BaseSelect.Icon className={styles.SelectIcon}>
                                            {renderIcon(icon)}
                                        </BaseSelect.Icon>}
                                        <BaseSelect.ItemText className={styles.ItemText}>{label}</BaseSelect.ItemText>
                                    </BaseSelect.Item>
                                ))}
                            </BaseSelect.List>
                        </BaseSelect.Popup>
                    </BaseSelect.Positioner>
                </BaseSelect.Portal>
            </BaseSelect.Root>
        </Field.Root>
    )
}

export default Select;
