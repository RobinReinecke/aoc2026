import { readFileSync } from 'node:fs';

const filePath = process.argv[2];

if (!filePath) {
  throw new Error('dude');
}

const lines = readFileSync(filePath, 'utf-8').split(/\r?\n/);

// Every room (and every recursively expanded block of rooms) has exactly one
// door in the centre of each side. The order matters: opposite doors are 2 apart.
enum Door {
  North = 0,
  East = 1,
  South = 2,
  West = 3,
}
const ALL_DOORS = [Door.North, Door.East, Door.South, Door.West];
const DOOR_DIRECTIONS: Record<Door, { rowStep: number; colStep: number }> = {
  [Door.North]: { rowStep: -1, colStep: 0 },
  [Door.East]: { rowStep: 0, colStep: 1 },
  [Door.South]: { rowStep: 1, colStep: 0 },
  [Door.West]: { rowStep: 0, colStep: -1 },
};

function oppositeDoor(door: Door): Door {
  return (door + 2) % 4;
}

type Room = {
  name: string;
  recursiveLayout: string[];
  mundaneLayout: string[];
};

// The full map is far too large to build, but we never need in full.
// A block of the map (a single mundane room or a whole expanded room) is fully
// described by a few shortest distances between its doors and edges.
type BlockSummary = {
  doorToDoor: number[][];
  leftEdgeToDoor: number[];
  doorToRightEdge: number[];
  leftEdgeToRightEdge: number;
};

type Summaries = Map<string, BlockSummary>;

function parseRooms(input: string[]): Room[] {
  const paragraphs = input
    .join('\n')
    .trim()
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim());

  const rooms: Room[] = [];

  for (let i = 0; i < paragraphs.length; i += 3) {
    const name = paragraphs[i]!.match(/^Room "(.)":$/)![1]!;

    rooms.push({
      name,
      recursiveLayout: paragraphs[i + 1]!.split('\n'),
      mundaneLayout: paragraphs[i + 2]!.split('\n'),
    });
  }

  return rooms;
}

// The doors are always in the middle of each side of the room
function doorPosition(size: number, door: Door): { row: number; col: number } {
  const middle = Math.floor(size / 2);
  switch (door) {
    case Door.North:
      return { row: 0, col: middle };
    case Door.East:
      return { row: middle, col: size - 1 };
    case Door.South:
      return { row: size - 1, col: middle };
    case Door.West:
      return { row: middle, col: 0 };
  }
}

function breadthFirstDistances(
  layout: string[],
  start: { row: number; col: number },
): number[][] {
  const size = layout.length;
  const distances = layout.map(() => new Array<number>(size).fill(Infinity));
  distances[start.row]![start.col] = 0;
  const queue = [start];

  for (let head = 0; head < queue.length; head++) {
    const { row, col } = queue[head]!;
    for (const { rowStep, colStep } of Object.values(DOOR_DIRECTIONS)) {
      const nextRow = row + rowStep;
      const nextCol = col + colStep;
      if (
        layout[nextRow]?.[nextCol] === '.' &&
        distances[nextRow]![nextCol] === Infinity
      ) {
        distances[nextRow]![nextCol] = distances[row]![col]! + 1;
        queue.push({ row: nextRow, col: nextCol });
      }
    }
  }
  return distances;
}

// For a single mundane room the left edge is just its west door and the
// right edge is just its east door, as those are the only openings.
function summarizeMundaneRoom(room: Room): BlockSummary {
  const size = room.mundaneLayout.length;

  const doorToDoor = ALL_DOORS.map((fromDoor) => {
    const distances = breadthFirstDistances(
      room.mundaneLayout,
      doorPosition(size, fromDoor),
    );
    return ALL_DOORS.map((toDoor) => {
      const { row, col } = doorPosition(size, toDoor);
      return distances[row]![col]!;
    });
  });

  return {
    doorToDoor,
    leftEdgeToDoor: doorToDoor[Door.West]!,
    doorToRightEdge: ALL_DOORS.map((door) => doorToDoor[door]![Door.East]!),
    leftEdgeToRightEdge: doorToDoor[Door.West]![Door.East]!,
  };
}

type DoorOfBlock = { row: number; col: number; door: Door };
type QueueEntry = { distance: number; target: DoorOfBlock };

function takeClosest(queue: QueueEntry[]): QueueEntry {
  let closestIndex = 0;
  for (let index = 1; index < queue.length; index++) {
    if (queue[index]!.distance < queue[closestIndex]!.distance) {
      closestIndex = index;
    }
  }
  return queue.splice(closestIndex, 1)[0]!;
}

// Dijkstra over the doors of the child blocks inside an expanded room.
// Inside a child we jump between its doors using the child's summary,
// and stepping through a door into the neighboring child costs 1.
function shortestDistancesInsideRoom(
  layout: string[],
  childSummaries: Summaries,
  sources: { start: DoorOfBlock; distance: number }[],
): (target: DoorOfBlock) => number {
  const size = layout.length;
  const nodeId = ({ row, col, door }: DoorOfBlock) =>
    (row * size + col) * 4 + door;

  const distances = new Array<number>(size * size * 4).fill(Infinity);
  const queue: QueueEntry[] = [];

  const relax = (target: DoorOfBlock, distance: number) => {
    if (distance < distances[nodeId(target)]!) {
      distances[nodeId(target)] = distance;
      queue.push({ distance, target });
    }
  };

  for (const { start, distance } of sources) relax(start, distance);

  while (queue.length > 0) {
    const { distance, target: current } = takeClosest(queue);
    if (distance > distances[nodeId(current)]!) continue;

    const child = childSummaries.get(layout[current.row]![current.col]!)!;
    for (const door of ALL_DOORS) {
      relax(
        { ...current, door },
        distance + child.doorToDoor[current.door]![door]!,
      );
    }

    const { rowStep, colStep } = DOOR_DIRECTIONS[current.door];
    const neighbor = {
      row: current.row + rowStep,
      col: current.col + colStep,
      door: oppositeDoor(current.door),
    };
    if (
      neighbor.row >= 0 &&
      neighbor.row < size &&
      neighbor.col >= 0 &&
      neighbor.col < size
    ) {
      relax(neighbor, distance + 1);
    }
  }

  return (target) => distances[nodeId(target)]!;
}

// Build the summary of an expanded room from the summaries of the blocks it contains.
function summarizeExpandedRoom(
  room: Room,
  childSummaries: Summaries,
): BlockSummary {
  const layout = room.recursiveLayout;
  const size = layout.length;

  const childAt = (row: number, col: number) =>
    childSummaries.get(layout[row]![col]!)!;

  const outerDoor = (door: Door): DoorOfBlock => ({
    ...doorPosition(size, door),
    door,
  });

  // The room's right edge consists of the right edges of its rightmost column of children.
  const distanceToRightEdge = (distanceTo: (target: DoorOfBlock) => number) => {
    let best = Infinity;

    for (let row = 0; row < size; row++) {
      for (const door of ALL_DOORS) {
        const viaChild =
          distanceTo({ row, col: size - 1, door }) +
          childAt(row, size - 1).doorToRightEdge[door]!;

        best = Math.min(best, viaChild);
      }
    }

    return best;
  };

  const doorToDoor: number[][] = [];
  const doorToRightEdge: number[] = [];

  for (const fromDoor of ALL_DOORS) {
    const distanceTo = shortestDistancesInsideRoom(layout, childSummaries, [
      { start: outerDoor(fromDoor), distance: 0 },
    ]);

    doorToDoor.push(ALL_DOORS.map((toDoor) => distanceTo(outerDoor(toDoor))));
    doorToRightEdge.push(distanceToRightEdge(distanceTo));
  }

  // The left edge is made of the left edges of the leftmost column of children.
  const leftEdgeSources = [];
  for (let row = 0; row < size; row++) {
    for (const door of ALL_DOORS) {
      leftEdgeSources.push({
        start: { row, col: 0, door },
        distance: childAt(row, 0).leftEdgeToDoor[door]!,
      });
    }
  }

  const distanceFromLeftEdge = shortestDistancesInsideRoom(
    layout,
    childSummaries,
    leftEdgeSources,
  );

  return {
    doorToDoor,
    leftEdgeToDoor: ALL_DOORS.map((door) =>
      distanceFromLeftEdge(outerDoor(door)),
    ),
    doorToRightEdge,
    leftEdgeToRightEdge: distanceToRightEdge(distanceFromLeftEdge),
  };
}

const rooms = parseRooms(lines);

// Work bottom-up: start with plain mundane rooms, then repeatedly wrap them in one more layer of recursive rooms.
let summaries: Summaries = new Map(
  rooms.map((room) => [room.name, summarizeMundaneRoom(room)]),
);

for (let layer = 0; layer <= 8; layer++) {
  const childSummaries = summaries;
  summaries = new Map(
    rooms.map((room) => [
      room.name,
      summarizeExpandedRoom(room, childSummaries),
    ]),
  );
}

console.log('Part 1: ', summaries.get('T')!.leftEdgeToRightEdge);
