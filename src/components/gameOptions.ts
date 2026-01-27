
import CrosswordIcon from '@/assets/icons/crossword_icon.svg';
import TriviaIcon from '@/assets/icons/trivia_icon.svg';
import { GameType } from '@/store/atoms/gameAtom';

export const gameOptions = [
    { label: 'Crossword', value: GameType.CROSSWORD, icon: CrosswordIcon },
    { label: 'Trivia', value: GameType.TRIVIA, icon: TriviaIcon },
];