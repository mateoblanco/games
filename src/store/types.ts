export type Annotation = {
    index: number;
    vertical: boolean;
    length: number;
    start: { x: number; y: number };
    clue?: string;
};
