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

// Broadcast mode: every instruction moves all robots at once, so the state is
// the positions of all robots together.
// Search these states with A* instead of BFS. BFS ran out of memory...
function minimumBroadcastInstructions(grid: string[]): number {
  const isFree = (p: Position) => {
    const tile = grid[p.row]?.[p.column];
    return tile !== undefined && tile !== '#';
  };

  const key = (robots: Position[]) =>
    robots.map((p) => `${p.row},${p.column}`).join(';');

  const distanceCache = new Map<string, number>();

  const distanceToShelter = (p: Position) => {
    const cacheKey = `${p.row},${p.column}`;
    if (!distanceCache.has(cacheKey)) {
      distanceCache.set(cacheKey, distanceToNearestShelter(grid, p));
    }
    return distanceCache.get(cacheKey)!;
  };

  // We need at least as many instructions as the robot furthest from its shelter is away.
  const lowerBound = (robots: Position[]) =>
    Math.max(...robots.map(distanceToShelter));

  // buckets[n] holds states that have `n = instructions so far + lower bound`
  const buckets: [Position[], number][][] = [];
  const fewestInstructions = new Map<string, number>();

  const push = (robots: Position[], instructions: number) => {
    const stateKey = key(robots);
    if (instructions >= (fewestInstructions.get(stateKey) ?? Infinity)) return;

    fewestInstructions.set(stateKey, instructions);
    (buckets[instructions + lowerBound(robots)] ??= []).push([
      robots,
      instructions,
    ]);
  };

  push(findTiles(grid, '@'), 0);

  for (let estimate = 0; estimate < buckets.length; estimate++) {
    for (const [robots, instructions] of buckets[estimate] ?? []) {
      if (instructions > fewestInstructions.get(key(robots))!) continue; // outdated entry
      if (lowerBound(robots) === 0) return instructions; // all robots in shelters

      for (const direction of directions) {
        const next = robots.map((p) => {
          const moved = {
            row: p.row + direction.row,
            column: p.column + direction.column,
          };
          return isFree(moved) ? moved : p; // blocked robots stay put
        });

        push(next, instructions + 1);
      }
    }
  }

  throw new Error('Why are we here?');
}

const product = (count: (grid: string[]) => number) =>
  regions
    .map(count)
    .reduce(
      (accumulator, instructions) => accumulator * BigInt(instructions),
      1n,
    );

console.log('Part 1:', product(minimumInstructions).toString());
console.log('Part 2:', product(minimumBroadcastInstructions).toString());
