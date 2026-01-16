export type Annotation = {
    index: number;
    vertical: boolean;
    word: string;
    start: { x: number; y: number };
    clue?: string;
  };