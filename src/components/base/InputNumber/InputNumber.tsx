import * as React from 'react';
import { NumberField, NumberFieldRootChangeEventDetails } from '@base-ui/react/number-field';
import styles from './InputNumber.module.scss';

type Props = {
    label: string;
    maxValue: number;
    minValue: number;
    value: number;
    onChange: (value: number) => void;
    disabled?: boolean;
}

export default function InputNumber(props: Props) {
    const id = React.useId();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const handleChange = (value: number | null, _eventDetails: NumberFieldRootChangeEventDetails) => {
        if (value !== null) {
            props.onChange(value);
        }
    }
    return (
        <NumberField.Root id={id} value={props.value} max={props.maxValue} min={props.minValue} className={styles.Field} onValueChange={handleChange} disabled={props.disabled}>
            <label htmlFor={id} className={styles.Label}>{props.label}</label>
            <NumberField.ScrubArea className={styles.ScrubArea}>
                <NumberField.ScrubAreaCursor className={styles.ScrubAreaCursor}>
                    <CursorGrowIcon />
                </NumberField.ScrubAreaCursor>
            </NumberField.ScrubArea>

            <NumberField.Group className={styles.Group}>
                <NumberField.Decrement className={styles.Decrement}>
                    <MinusIcon />
                </NumberField.Decrement>
                <NumberField.Input className={styles.Input} />
                <NumberField.Increment className={styles.Increment}>
                    <PlusIcon />
                </NumberField.Increment>
            </NumberField.Group>
        </NumberField.Root>
    );
}

function CursorGrowIcon(props: React.ComponentProps<'svg'>) {
    return (
        <svg
            width="26"
            height="14"
            viewBox="0 0 24 14"
            fill="black"
            stroke="white"
            xmlns="http://www.w3.org/2000/svg"
            {...props}
        >
            <path d="M19.5 5.5L6.49737 5.51844V2L1 6.9999L6.5 12L6.49737 8.5L19.5 8.5V12L25 6.9999L19.5 2V5.5Z" />
        </svg>
    );
}

function PlusIcon(props: React.ComponentProps<'svg'>) {
    return (
        <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            stroke="currentcolor"
            strokeWidth="1.6"
            xmlns="http://www.w3.org/2000/svg"
            {...props}
        >
            <path d="M0 5H5M10 5H5M5 5V0M5 5V10" />
        </svg>
    );
}

function MinusIcon(props: React.ComponentProps<'svg'>) {
    return (
        <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            stroke="currentcolor"
            strokeWidth="1.6"
            xmlns="http://www.w3.org/2000/svg"
            {...props}
        >
            <path d="M0 5H10" />
        </svg>
    );
}
