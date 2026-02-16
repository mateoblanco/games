import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { CrosswordPowerUp, PowerUp } from "@/store/atoms/common";
import { useAtom } from "jotai";

export const usePowerUps = () => {
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const powerUps = crosswordData.gameConfig.powerUps;
    const getCellKey = (row: number, col: number) => `${row}-${col}`;

    const getPowerUp = (type: CrosswordPowerUp) =>
        powerUps.find((powerUp) => powerUp.type === type);

    const decrementPowerUpUses = (type: CrosswordPowerUp, list: PowerUp[]) =>
        list.map((powerUp) =>
            powerUp.type === type
                ? { ...powerUp, uses: Math.max(powerUp.uses - 1, 0) }
                : powerUp
        );

    const handleLetterPowerUp = () => {
        const activeCell = crosswordData.activeCell;
        const grid = crosswordData.grid;
        const letterPowerUp = getPowerUp("letter");
        if (!activeCell || !grid || !letterPowerUp?.active || letterPowerUp.uses <= 0) return;

        const { row, col } = activeCell;
        const gridRow = grid[row];
        if (!gridRow || gridRow[col] === '#') return;

        const correctLetter = gridRow[col].toUpperCase();
        const existingLetter = crosswordData.userInput?.[row]?.[col]?.toUpperCase() ?? "";

        if (existingLetter === correctLetter) return;

        const newUserInput = [...(crosswordData.userInput || [])];
        if (!newUserInput[row]) {
            newUserInput[row] = [];
        }
        newUserInput[row] = [...newUserInput[row]];
        newUserInput[row][col] = correctLetter;

        setCrosswordData(prev => ({
            ...prev,
            userInput: newUserInput,
            powerUpLetterCells: prev.powerUpLetterCells.includes(getCellKey(row, col))
                ? prev.powerUpLetterCells
                : [...prev.powerUpLetterCells, getCellKey(row, col)],
            gameConfig: {
                ...prev.gameConfig,
                powerUps: decrementPowerUpUses("letter", prev.gameConfig.powerUps),
            },
        }));
    }

    const handleWordPowerUp = () => {
        const activeWord = crosswordData.activeWord;
        const grid = crosswordData.grid;
        const wordPowerUp = getPowerUp("word");
        if (!activeWord || !grid || !wordPowerUp?.active || wordPowerUp.uses <= 0) return;

        const { start, word: wordText, vertical } = activeWord;
        const newUserInput = [...(crosswordData.userInput || [])];

        for (let i = 0; i < wordText.length; i++) {
            const row = vertical ? start.y + i : start.y;
            const col = vertical ? start.x : start.x + i;
            const gridRow = grid[row];
            if (!gridRow || gridRow[col] === '#') continue;

            const correctLetter = gridRow[col].toUpperCase();
            if (!newUserInput[row]) {
                newUserInput[row] = [];
            }
            newUserInput[row] = [...newUserInput[row]];
            newUserInput[row][col] = correctLetter;
        }

        setCrosswordData(prev => ({
            ...prev,
            userInput: newUserInput,
            powerUpWordIndexes: prev.powerUpWordIndexes.includes(activeWord.index)
                ? prev.powerUpWordIndexes
                : [...prev.powerUpWordIndexes, activeWord.index],
            gameConfig: {
                ...prev.gameConfig,
                powerUps: decrementPowerUpUses("word", prev.gameConfig.powerUps),
            },
        }));
    }

    return {
        handleLetterPowerUp,
        handleWordPowerUp,
    }
}