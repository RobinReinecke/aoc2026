import { readFileSync } from 'node:fs';

const filePath = process.argv[2];

if (!filePath) {
  throw new Error('still noooooo');
}

const lines = readFileSync(filePath, 'utf-8').split(/\r?\n/);

const forest: string[][] = lines.map((line) => line.split(''));

const forestWidth = lines.at(0)?.length ?? 0;
const forestHeight = lines.length;

let squareCount = 0;
let rotatedSquareCount = 0;

for (let i = 0; i < forestHeight; i++) {
  for (let j = 0; j < forestWidth; j++) {
    if (forest[i]![j] == '.') continue; // no tree here

    // Task 1:
    for (let k = j + 1; k < forestWidth; k++) {
      if (forest[i]![k] == '#') {
        // potential square. Side length `n`
        const n = k - j;
        if (forest.at(i + n)?.[j] == '#' && forest.at(i + n)?.[k] == '#') {
          squareCount++;
        }
      }
    }

    // Task 2: Find rotated squares
    for (let k = i + 1; k < forestHeight; k++) {
      for (let l = j + 1; l < forestWidth; l++) {
        if (forest[k]?.[l] == '#') {
          // potential rotated square.
          if (
            forest[i + (l - j)]?.[j - (k - i)] == '#' &&
            forest[k + (l - j)]?.[l - (k - i)] == '#'
          ) {
            rotatedSquareCount++;
          }
        }
      }
    }
  }
}

console.log(`Task 1: This forest has ${squareCount} squares.`);
console.log(
  `Task 2: This forest has ${squareCount + rotatedSquareCount} squares`,
);
