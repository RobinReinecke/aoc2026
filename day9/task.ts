import { readFileSync } from 'node:fs';

const filePath = process.argv[2];

if (!filePath) {
  throw new Error('no ice cream for you');
}

const lines = readFileSync(filePath, 'utf-8').split(/\r?\n/);

type Direction = 'up' | 'down' | 'left' | 'right';

const CONNECTIONS: Record<string, Direction[]> = {
  '|': ['up', 'down'],
  '-': ['left', 'right'],
  F: ['down', 'right'],
  '7': ['down', 'left'],
  L: ['up', 'right'],
  J: ['up', 'left'],
};

// [direction, rowOffset, columnOffset, direction the neighbor must point to us]
const NEIGHBORS: [Direction, number, number, Direction][] = [
  ['up', -1, 0, 'down'],
  ['down', 1, 0, 'up'],
  ['left', 0, -1, 'right'],
  ['right', 0, 1, 'left'],
];

const PRINT_TIME: Record<string, number> = {
  '|': 2,
  '-': 3,
  F: 5,
  '7': 7,
  L: 11,
  J: 13,
};

function printBoard(board: string[][]) {
  for (const row of board) {
    console.log(row.join(''));
  }
}

function deduceTraces(input: string[][]): string[][] {
  const board = structuredClone(input);

  function deduceTrace(row: number, column: number): boolean {
    // Probe each connection to see which shapes are valid at this position
    const candidates = Object.keys(CONNECTIONS).filter((connection) =>
      // All neighbors must either connect correctly or be damaged
      NEIGHBORS.every(([direction, dRow, dColumn, opposite]) => {
        const neighbor = board[row + dRow]?.[column + dColumn];

        if (neighbor === '.') return true;

        const neighborConnects =
          neighbor !== undefined &&
          (CONNECTIONS[neighbor]?.includes(opposite) ?? false);

        // If the neighbor connects to us, we must connect back.
        // Otherwise, we must not connect
        return (
          CONNECTIONS[connection]!.includes(direction) === neighborConnects
        );
      }),
    );

    if (candidates.length === 1) {
      board[row]![column] = candidates[0]!;
      return true;
    }
    return false;
  }

  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < board.length; i++) {
      for (let j = 0; j < board[i]!.length; j++) {
        if (board[i]![j] === '.' && deduceTrace(i, j)) {
          changed = true;
        }
      }
    }
  }

  return board;
}

function printTime(board: string[][]): number {
  let total = 0;
  board.forEach((row, i) =>
    row.forEach((tile, j) => {
      const base = PRINT_TIME[tile];
      if (base) total += base * (1 + i + 1000 * j);
    }),
  );
  return total;
}

const board: string[][] = lines.map((line) => line.split(''));
console.log('Input: ');
printBoard(board);
const deducedBoard = deduceTraces(board);
console.log('After: ');
printBoard(deducedBoard);
console.log('Print time:', printTime(deducedBoard));
