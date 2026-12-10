import { readFileSync } from 'node:fs';

const filePath = process.argv[2];

if (!filePath) {
  throw new Error('lul');
}

const regions = readFileSync(filePath, 'utf-8')
  .trim()
  .split(/\r?\n\s*\r?\n/) // split blocks
  .map((block) => block.split(/\r?\n/));

type Position = { row: number; column: number };

const directions: Position[] = [
  { row: -1, column: 0 }, // LEFT
  { row: 1, column: 0 }, // RIGHT
  { row: 0, column: -1 }, // UP
  { row: 0, column: 1 }, // DOWN
];

function findTiles(grid: string[], tile: string): Position[] {
  const positions: Position[] = [];

  for (let i = 0; i < grid.length; i++) {
    for (let j = 0; j < (grid[0]?.length ?? 0); j++) {
      if (grid[i]![j] === tile) positions.push({ row: i, column: j });
    }
  }

  return positions;
}

// BFS from the start until the first shelter is reached
function distanceToNearestShelter(grid: string[], start: Position): number {
  const visited = new Set<string>([`${start.row},${start.column}`]);
  let frontier: Position[] = [start];

  for (let distance = 0; frontier.length > 0; distance++) {
    const nextFrontier: Position[] = [];

    for (const current of frontier) {
      if (grid[current.row]![current.column] === 'S') return distance;

      for (const direction of directions) {
        const next = {
          row: current.row + direction.row,
          column: current.column + direction.column,
        };
        const tile = grid[next.row]?.[next.column];
        const key = `${next.row},${next.column}`;
        if (tile === undefined || tile === '#' || visited.has(key)) continue;

        visited.add(key);
        nextFrontier.push(next);
      }
    }

    frontier = nextFrontier;
  }

  throw new Error('Why are we here?');
}

// Assuming that robots always have a distinct area and do not compete over a shelter
function minimumInstructions(grid: string[]): number {
  return findTiles(grid, '@')
    .map((robot) => distanceToNearestShelter(grid, robot))
    .reduce((sum, distance) => sum + distance, 0);
}

const product = regions
  .map(minimumInstructions)
  .reduce(
    (accumulator, instructions) => accumulator * BigInt(instructions),
    1n,
  );

console.log(product.toString());
