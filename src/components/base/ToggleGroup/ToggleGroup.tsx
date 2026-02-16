import * as React from 'react';
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group';
import styles from './ToggleGroup.module.scss';


type Props = {
  value: string
  onChange: (value: string) => void
  options: { label: string, value: string }[]
}

export default function ToggleGroup({ value, onChange, options }: Props) {


  const handleChange = (value: string | undefined) => {
    if(value){
      onChange(value)

    }
  }

  return (
    <BaseToggleGroup value={[value]} className={styles.Panel} onValueChange={(value) => handleChange(value[0])} defaultValue={[value]}>
      {options.map((option) => {
        return (
          <Toggle key={option.value} aria-label={option.label} value={option.value} className={styles.Button} >
            {option.label}
          </Toggle>
        )
      })}

    </BaseToggleGroup>
  );
}