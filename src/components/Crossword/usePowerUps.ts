import { CrosswordPowerUp, PowerUp } from "@/store/atoms/common";
import { useAtom } from "jotai";
import { getWordCellKeys, isCellLocked } from "./CrosswordGrid/Cell/helpers";
import { useScopedCrosswordAtom } from "./CrosswordModeProvider";

export const usePowerUps = () => {
    const crosswordAtom = useScopedCrosswordAtom();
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
        const activeCell = crosswordData.game.activeCell;
        const grid = crosswordData.game.grid;
        const letterPowerUp = getPowerUp("letter");
        if (!activeCell || !grid || !letterPowerUp?.active || letterPowerUp.uses <= 0) return;

        const { row, col } = activeCell;
        const gridRow = grid[row];
        if (!gridRow || gridRow[col] === '#') return;
        if (isCellLocked(crosswordData.game.lockedCellKeys, row, col)) return;

        const correctLetter = gridRow[col].toUpperCase();
        const existingLetter = crosswordData.game.userInput?.[row]?.[col]?.toUpperCase() ?? "";

        if (existingLetter === correctLetter) return;

        const newUserInput = [...(crosswordData.game.userInput || [])];
        if (!newUserInput[row]) {
            newUserInput[row] = [];
        }
        newUserInput[row] = [...newUserInput[row]];
        newUserInput[row][col] = correctLetter;

        setCrosswordData(prev => ({
            ...prev,
            game: {
                ...prev.game,
                userInput: newUserInput,
                usedPowerUps: [...(prev.game.usedPowerUps || []), "letter"],
                lockedCellKeys: prev.game.lockedCellKeys.includes(getCellKey(row, col))
                    ? prev.game.lockedCellKeys
                    : [...prev.game.lockedCellKeys, getCellKey(row, col)],
                powerUpLetterCells: prev.game.powerUpLetterCells.includes(getCellKey(row, col))
                    ? prev.game.powerUpLetterCells
                    : [...prev.game.powerUpLetterCells, getCellKey(row, col)],
            },
            gameConfig: {
                ...prev.gameConfig,
                powerUps: decrementPowerUpUses("letter", prev.gameConfig.powerUps),
            },
        }));
    }

    const handleWordPowerUp = () => {
        const activeWord = crosswordData.game.activeWord;
        const grid = crosswordData.game.grid;
        const wordPowerUp = getPowerUp("word");
        if (!activeWord || !grid || !wordPowerUp?.active || wordPowerUp.uses <= 0) return;

        const wordCellKeys = getWordCellKeys(activeWord);
        const isWordAlreadyLockedOrCorrect = wordCellKeys.every((key) => {
            const [rowString, colString] = key.split("-");
            const row = Number(rowString);
            const col = Number(colString);
            const gridRow = grid[row];
            if (!gridRow || gridRow[col] === '#') return true;

            const existingLetter = crosswordData.game.userInput?.[row]?.[col]?.toUpperCase() ?? "";
            const correctLetter = gridRow[col].toUpperCase();
            return isCellLocked(crosswordData.game.lockedCellKeys, row, col) || existingLetter === correctLetter;
        });
        if (isWordAlreadyLockedOrCorrect) return;

        const { start, word: wordText, vertical } = activeWord;
        const newUserInput = [...(crosswordData.game.userInput || [])];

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
            game: {
                ...prev.game,
                userInput: newUserInput,
                usedPowerUps: [...(prev.game.usedPowerUps || []), "word"],
                lockedCellKeys: Array.from(new Set([...prev.game.lockedCellKeys, ...wordCellKeys])),
                powerUpWordIndexes: prev.game.powerUpWordIndexes.includes(activeWord.index)
                    ? prev.game.powerUpWordIndexes
                    : [...prev.game.powerUpWordIndexes, activeWord.index],
            },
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
