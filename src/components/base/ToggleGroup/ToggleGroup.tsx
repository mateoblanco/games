import * as React from 'react';
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group';
import styles from './ToggleGroup.module.scss';
import { GameType } from '@/store/atoms/common';
import classNames from 'classnames';


type Props = {
  value: string
  onChange: (value: string) => void
  options: { label: string, value: string }[]
  gameType?: GameType
}

export default function ToggleGroup(props: Props) {


  const handleChange = (value: string | undefined) => {
    if(value){
      props.onChange(value)

    }
  }

  const buttonClasses = classNames(styles.Button, {
    [styles.crossword]: props.gameType === GameType.CROSSWORD,
    [styles.trivia]: props.gameType === GameType.TRIVIA,
  })

  const panelClasses = classNames(styles.Panel, {
    [styles.crossword]: props.gameType === GameType.CROSSWORD,
    [styles.trivia]: props.gameType === GameType.TRIVIA,
  })

  return (
    <BaseToggleGroup value={[props.value]} className={panelClasses} onValueChange={(value) => handleChange(value[0])} defaultValue={[props.value]}>
      {props.options.map((option) => {
        return (
          <Toggle key={option.value} aria-label={option.label} value={option.value} className={buttonClasses} >
            {option.label}
          </Toggle>
        )
      })}

    </BaseToggleGroup>
  );
}