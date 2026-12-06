import { readFileSync } from 'node:fs';

const filePath = process.argv[2];

if (!filePath) {
  throw new Error('hell no');
}

const lines = readFileSync(filePath, 'utf-8').split(/\r?\n/);

function buildAdjacencyMap(): Map<number, number[]> {
  const result = new Map<number, number[]>();

  function addToAdjacencyMap(vertex: number, neighbors: number[]) {
    const existingValue = result.get(vertex);
    if (existingValue) {
      result.set(vertex, [...new Set([...existingValue, ...neighbors])]);
    } else {
      result.set(vertex, neighbors);
    }
  }

  for (const line of lines) {
    const [vertexString, neighborString] = line.split('-');
    const neighbors = neighborString!.split(',').map((val) => Number(val));
    const vertex = Number(vertexString);

    addToAdjacencyMap(vertex, neighbors);
    for (const neighbor of neighbors) {
      addToAdjacencyMap(neighbor, [vertex]);
    }
  }
  return result;
}

const adjacencyMapPartOne = buildAdjacencyMap();

while (adjacencyMapPartOne.size > 1) {
  // strip outer ring
  const removedEntries: number[] = [];
  for (const [key, val] of adjacencyMapPartOne.entries()) {
    if (val.length != 4) {
      adjacencyMapPartOne.delete(key);
      removedEntries.push(key);
    }
  }
  // update remaining adjacency list
  for (const value of adjacencyMapPartOne.values()) {
    for (const removedEntry of removedEntries) {
      const index = value.indexOf(removedEntry);
      if (index !== -1) {
        value.splice(index, 1);
      }
    }
  }
}

console.log('Center light: ', Array.from(adjacencyMapPartOne.keys())[0]);

const adjacencyMapPartTwo = buildAdjacencyMap();

function rebuildGrid(adjacencyMap: Map<number, number[]>) {
  const vertexDegree = (id: number) => adjacencyMap.get(id)!.length;
  const placed = new Set<number>();

  // Start at one corner
  const corner = [...adjacencyMap.keys()].find((id) => vertexDegree(id) == 2)!;
  const firstRow = [corner];
  placed.add(corner);

  // picking one of the two directions
  let current = adjacencyMap.get(corner)![0]!;

  while (true) {
    firstRow.push(current);
    placed.add(current);

    // check if we reached the other corner
    if (vertexDegree(current) == 2) break;

    // get the next vertex we haven't seen and is on the same row
    current = adjacencyMap
      .get(current)!
      .find((id) => !placed.has(id) && vertexDegree(id) < 4)!;
  }

  // now that we have the first row, we can place the next one.
  // Because each upper light has only one unplaced neighbor left
  const grid: number[][] = [firstRow];
  for (let i = 1; i < firstRow.length; i++) {
    const row = grid[i - 1]!.map(
      (upperVertex) =>
        adjacencyMap.get(upperVertex)!.find((id) => !placed.has(id))!,
    );
    grid.push(row);
    row.forEach((id) => placed.add(id));
  }

  return grid;
}

const grid = rebuildGrid(adjacencyMapPartTwo);

const localPositions = new Map<number, [number, number]>();

grid.forEach((row, rowIndex) =>
  row.forEach((id, columnIndex) =>
    localPositions.set(id, [rowIndex, columnIndex]),
  ),
);

const targets = { 1: [47, 30], 2: [29, 59], 3: [56, 35] };

const [column1, row1] = localPositions.get(1)!;

const offsetFrom1 = (id: number) => {
  const [column, row] = localPositions.get(id)!;
  return [column - column1, row - row1] as const;
};

// Solve the equation for each light:
// pos(light) - pos(1) = offsetColumn(light) * u + offsetRow(light) * v
// With offset..() being the offset from light 1

const [a2, b2] = offsetFrom1(2);
const [a3, b3] = offsetFrom1(3);
const d2 = [
  targets[2]![0]! - targets[1]![0]!,
  targets[2]![1]! - targets[1]![1]!,
];
const d3 = [
  targets[3]![0]! - targets[1]![0]!,
  targets[3]![1]! - targets[1]![1]!,
];

// pos(light2) = pos(1) + d(col2) * u + d(col2) * v
// pos(light3) = pos(1) + d(col3) * u + d(col3) * v
// https://en.wikipedia.org/wiki/Cramer%27s_rule

const det = a2 * b3 - a3 * b2;
const u = [0, 1].map((i) => (b3 * d2[i]! - b2 * d3[i]!) / det);
const v = [0, 1].map((i) => (a2 * d3[i]! - a3 * d2[i]!) / det);

const dTarget = offsetFrom1(2026);
const result = [0, 1].map(
  (i) => targets[1]![i]! + dTarget[i]! * u[i]! + dTarget[i]! * v[i]!,
);

console.log('Light is at ', result.join(','));
