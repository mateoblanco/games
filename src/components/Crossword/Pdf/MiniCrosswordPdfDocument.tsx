import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

const GRID = [
  ["", "", "#", "", ""],
  ["", "#", "", "#", ""],
  ["", "", "", "", ""],
  ["", "#", "", "#", ""],
  ["", "", "#", "", ""],
] as const;

const LETTERS = [
  ["C", "A", "", "R", "T"],
  ["R", "", "L", "", "E"],
  ["O", "S", "S", "W", "O"],
  ["S", "", "E", "", "R"],
  ["S", "D", "", "P", "D"],
] as const;

const CELL_SIZE = 34;

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingHorizontal: 40,
    paddingBottom: 32,
    fontSize: 12,
    color: "#111827",
  },
  title: {
    fontSize: 26,
    fontWeight: 700,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 12,
    color: "#4B5563",
    marginBottom: 18,
  },
  grid: {
    borderWidth: 1,
    borderColor: "#111827",
    width: GRID[0].length * CELL_SIZE,
  },
  row: {
    flexDirection: "row",
  },
  cell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    borderWidth: 0.5,
    borderColor: "#111827",
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  blockedCell: {
    backgroundColor: "#111827",
  },
  cellNumber: {
    position: "absolute",
    top: 2,
    left: 3,
    fontSize: 7,
    color: "#111827",
  },
  letter: {
    fontSize: 15,
    fontWeight: 700,
  },
});

const shouldShowCellNumber = (row: number, col: number): boolean => {
  const isBlocked = GRID[row][col] === "#";
  if (isBlocked) return false;

  const startsAcross = col === 0 || GRID[row][col - 1] === "#";
  const startsDown = row === 0 || GRID[row - 1][col] === "#";

  return startsAcross || startsDown;
};

const buildCellNumbers = (): Record<string, number> => {
  const numbers: Record<string, number> = {};
  let nextNumber = 1;

  for (let row = 0; row < GRID.length; row++) {
    for (let col = 0; col < GRID[row].length; col++) {
      if (shouldShowCellNumber(row, col)) {
        numbers[`${row}-${col}`] = nextNumber++;
      }
    }
  }

  return numbers;
};

const CELL_NUMBERS = buildCellNumbers();

const MiniCrosswordPdfDocument = () => (
  <Document title="Mini Crossword Example">
    <Page size="A4" style={styles.page}>
      <Text style={styles.title}>Crossword</Text>
      <Text style={styles.subtitle}>test</Text>

      <View style={styles.grid}>
        {GRID.map((row, rowIndex) => (
          <View key={`row-${rowIndex}`} style={styles.row}>
            {row.map((value, colIndex) => {
              const key = `${rowIndex}-${colIndex}`;
              const isBlocked = value === "#";

              return (
                <View
                  key={key}
                  style={[styles.cell, isBlocked ? styles.blockedCell : {}]}
                >
                  {!isBlocked && CELL_NUMBERS[key] && (
                    <Text style={styles.cellNumber}>{CELL_NUMBERS[key]}</Text>
                  )}
                  {!isBlocked && (
                    <Text style={styles.letter}>{LETTERS[rowIndex][colIndex]}</Text>
                  )}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </Page>
  </Document>
);

export default MiniCrosswordPdfDocument;
