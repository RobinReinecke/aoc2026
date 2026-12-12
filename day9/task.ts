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

// Shapes that fit at this position, judging only by the direct neighbors
function localCandidates(board: string[][], row: number, column: number) {
  return Object.keys(CONNECTIONS).filter((connection) =>
    // All neighbors must either connect correctly or be damaged
    NEIGHBORS.every(([direction, dRow, dColumn, opposite]) => {
      const neighbor = board[row + dRow]?.[column + dColumn];

      if (neighbor === '.') return true;

      const neighborConnects =
        neighbor !== undefined &&
        (CONNECTIONS[neighbor]?.includes(opposite) ?? false);

      // If the neighbor connects to us, we must connect back.
      // Otherwise, we must not connect
      return CONNECTIONS[connection]!.includes(direction) === neighborConnects;
    }),
  );
}

function deduceTraces(input: string[][]): string[][] {
  const board = structuredClone(input);

  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < board.length; i++) {
      for (let j = 0; j < board[i]!.length; j++) {
        if (board[i]![j] !== '.') continue;
        const candidates = localCandidates(board, i, j);
        if (candidates.length === 1) {
          board[i]![j] = candidates[0]!;
          changed = true;
        }
      }
    }
  }

  return board;
}

// Walk along the traces starting in `direction` until we reach a damaged tile
function followTrace(
  board: string[][],
  row: number,
  column: number,
  direction: Direction,
): [number, number] {
  while (true) {
    const [, dRow, dColumn, cameFrom] = NEIGHBORS.find(
      ([d]) => d === direction,
    )!;

    row += dRow;
    column += dColumn;

    const tile = board[row]![column]!;
    if (tile === '.') return [row, column];

    direction = CONNECTIONS[tile]!.find((d) => d !== cameFrom)!;
  }
}

function closesLoop(
  board: string[][],
  row: number,
  column: number,
  shape: string,
): boolean {
  const [endRow, endColumn] = followTrace(
    board,
    row,
    column,
    CONNECTIONS[shape]![0]!,
  );

  return endRow === row && endColumn === column;
}

function isLastDamaged(board: string[][]): boolean {
  return board.flat().filter((tile) => tile === '.').length === 1;
}

// Like part 1, but a shape may not close a loop unless it is the very last
// damaged tile. When stuck, guess the tile with the fewest options and backtrack.
function repairBoard(input: string[][]): string[][] | undefined {
  const board = structuredClone(input);

  const candidatesAt = (row: number, column: number) =>
    localCandidates(board, row, column).filter(
      (shape) => !closesLoop(board, row, column, shape) || isLastDamaged(board),
    );

  let guess: { row: number; column: number; options: string[] } | undefined;
  let changed = true;

  while (changed) {
    changed = false;
    guess = undefined;
    for (let i = 0; i < board.length; i++) {
      for (let j = 0; j < board[i]!.length; j++) {
        if (board[i]![j] !== '.') continue;

        const options = candidatesAt(i, j);
        if (options.length === 0) return undefined; // dead end

        if (options.length === 1) {
          board[i]![j] = options[0]!;
          changed = true;
        } else if (!guess || options.length < guess.options.length) {
          guess = { row: i, column: j, options };
        }
      }
    }
  }

  if (!guess) return board; // nothing damaged left

  for (const option of guess.options) {
    const attempt = structuredClone(board);
    attempt[guess.row]![guess.column] = option;
    const solved = repairBoard(attempt);
    if (solved) return solved;
  }

  return undefined;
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

const repairedBoard = repairBoard(board);
console.log('Repaired: ');
printBoard(repairedBoard!);
console.log('Part 2 print time:', printTime(repairedBoard!));
