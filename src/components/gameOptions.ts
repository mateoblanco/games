
import CrosswordIcon from '@/assets/icons/crossword.svg';
import TriviaIcon from '@/assets/icons/trivia.svg';
import { GameType } from '@/store/atoms/gameAtom';

export const gameOptionsMeta = [
    { value: GameType.CROSSWORD, icon: CrosswordIcon },
    { value: GameType.TRIVIA, icon: TriviaIcon },
];

