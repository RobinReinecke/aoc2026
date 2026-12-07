import { readFileSync } from 'node:fs';

const filePath = process.argv[2];

if (!filePath) {
  throw new Error('hell no');
}

const lines = readFileSync(filePath, 'utf-8').split(/\r?\n/);

interface Coordinates {
  x: number;
  y: number;
}

interface Instruction {
  id: string;
  type: 'at' | 'between' | 'from';
  dependencies?: string[];
  coordinates?: Coordinates;
  distance?: { x: number; y: number };
}

function parseInstruction(line: string): Instruction {
  const atMatch = line.match(/([A-Z]+) is at (\d+),(\d+)/);
  if (atMatch?.length == 4) {
    return {
      id: atMatch[1]!,
      type: 'at',
      coordinates: { x: Number(atMatch[2]), y: Number(atMatch[3]) },
    };
  }

  const betweenMatch = line.match(/([A-Z]+) is between ([A-Z]+) and ([A-Z]+)/);

  if (betweenMatch?.length == 4) {
    return {
      id: betweenMatch[1]!,
      type: 'between',
      dependencies: [betweenMatch[2]!, betweenMatch[3]!],
    };
  }

  const fromMatch = line.match(
    /([A-Z]+) is ((?:-|\+)\d+),((?:-|\+)\d+) from ([A-Z]+)/,
  );
  if (fromMatch?.length == 5) {
    return {
      id: fromMatch[1]!,
      type: 'from',
      distance: { x: Number(fromMatch[2]), y: Number(fromMatch[3]) },
      dependencies: [fromMatch[4]!],
    };
  }

  throw new Error('WHAT THE FUCK MAN');
}

const instructions: Instruction[] = [];
for (const line of lines) {
  instructions.push(parseInstruction(line));
}

const coordinatesCache = new Map<string, Coordinates>();

// so this only works for part 1 where a location is completely determined at the end by `at` instructions
function getCoordinates(id: string): Coordinates | null {
  if (coordinatesCache.has(id)) return coordinatesCache.get(id)!;

  const instruction = instructions.find((instruction) => instruction.id == id);

  if (!instruction) {
    // As it turns out in part 2, we do not have instructions for all IDs...
    return null;
  }

  if (instruction.type == 'at') {
    coordinatesCache.set(instruction.id, instruction.coordinates!);
    return instruction.coordinates!;
  }

  if (instruction.type == 'between') {
    const dependencyOneCoordinates = getCoordinates(
      instruction.dependencies![0]!,
    );
    const dependencyTwoCoordinates = getCoordinates(
      instruction.dependencies![1]!,
    );
    if (!dependencyOneCoordinates || !dependencyTwoCoordinates) {
      return null;
    }
    const coordinates = {
      x: (dependencyOneCoordinates.x + dependencyTwoCoordinates.x) / 2,
      y: (dependencyOneCoordinates.y + dependencyTwoCoordinates.y) / 2,
    };

    coordinatesCache.set(instruction.id, coordinates);

    return coordinates;
  }

  if (instruction.type == 'from') {
    const dependency = getCoordinates(instruction.dependencies![0]!);
    if (!dependency) {
      return null;
    }
    const coordinates = {
      x: dependency.x + instruction.distance!.x,
      y: dependency.y + instruction.distance!.y,
    };

    coordinatesCache.set(instruction.id, coordinates);

    return coordinates;
  }

  return null;
}

console.log('Shovel is at', getCoordinates('SHOVEL'));

// Because we have unknown IDs that don't resolve, we need to store the unknowns
// and use them to create equations.
// X is +34,+31 from MWK -> X = MWK + (34, 31)
interface Expression {
  x: number;
  y: number;
  unknowns: Map<string, number>;
}

const expressionCache = new Map<string, Expression>();
const unknown = (id: string): Expression => ({
  x: 0,
  y: 0,
  unknowns: new Map([[id, 1]]),
});
const scaleExpression = (a: Expression, factor: number) =>
  addExpressions(
    {
      x: 0,
      y: 0,
      unknowns: new Map(),
    },
    a,
    factor,
  );

function getExpression(id: string) {
  if (expressionCache.has(id)) return expressionCache.get(id)!;

  const instruction = instructions.find((i) => i.id == id);
  const result = instruction
    ? convertInstructionToExpression(instruction)
    : unknown(id);

  expressionCache.set(id, result);

  return result;
}

// a + factor * b
function addExpressions(a: Expression, b: Expression, factor = 1): Expression {
  const unknowns = new Map(a.unknowns);

  // add b's unknowns to a's. Remove them if they cancel out
  for (const [id, unknownFactor] of b.unknowns) {
    const sum = (unknowns.get(id) ?? 0) + factor * unknownFactor;

    if (sum == 0) {
      unknowns.delete(id);
      continue;
    }
    unknowns.set(id, sum);
  }

  return { x: a.x + factor * b.x, y: a.y + factor * b.y, unknowns };
}

function convertInstructionToExpression(instruction: Instruction): Expression {
  if (instruction.type == 'at') {
    // ID = (x, y)
    return {
      x: instruction.coordinates!.x,
      y: instruction.coordinates!.y,
      unknowns: new Map(),
    };
  }

  if (instruction.type == 'between') {
    // ID = 1/2 * (a + b)
    const a = getExpression(instruction.dependencies![0]!);
    const b = getExpression(instruction.dependencies![1]!);
    return scaleExpression(addExpressions(a, b), 0.5);
  }

  if (instruction.type == 'from') {
    // ID = dependency + (dx, dy)
    const dependency = getExpression(instruction.dependencies![0]!);
    return addExpressions(dependency, {
      x: instruction.distance!.x,
      y: instruction.distance!.y,
      unknowns: new Map(),
    });
  }

  throw new Error('Should not happen');
}

// So, apparently we got multiple instructions for some IDs.
// So we know that both instructions describe the same location.
// expressionA - expressionB = 0
const equations: Expression[] = [];
for (const id of new Set(instructions.map((instruction) => instruction.id))) {
  const idInstructions = instructions.filter(
    (instruction) => instruction.id == id,
  );

  const firstExpression = getExpression(id);

  for (let i = 1; i < idInstructions.length; i++) {
    equations.push(
      addExpressions(
        firstExpression,
        convertInstructionToExpression(idInstructions[i]!),
        -1,
      ),
    );
  }
}

const solvedUnknowns = new Map<string, Expression>();

// fill in the unknowns we already know
function expandExpression(expression: Expression): Expression {
  let result: Expression = {
    x: expression.x,
    y: expression.y,
    unknowns: new Map(),
  };

  for (const [id, unknownFactor] of expression.unknowns) {
    result = addExpressions(
      result,
      solvedUnknowns.has(id)
        ? expandExpression(solvedUnknowns.get(id)!)
        : unknown(id),
      unknownFactor,
    );
  }

  return result;
}

for (const equation of equations) {
  const expandedEquation = expandExpression(equation);
  const firstUnknown = expandedEquation.unknowns.entries().next().value;

  if (!firstUnknown) continue; // no unknowns left after plugging the solved ones in. Nothing new to learn

  // At this place we know: equation = factor * Unknown + rest = 0.
  // Resulting in Unknown = rest * (-1 / factor)
  const [unknownId, factor] = firstUnknown;

  const rest: Expression = {
    x: expandedEquation.x,
    y: expandedEquation.y,
    unknowns: new Map(expandedEquation.unknowns),
  };
  rest.unknowns.delete(unknownId);

  solvedUnknowns.set(unknownId, scaleExpression(rest, -1 / factor));
}

console.log('X is at: ', expandExpression(getExpression('X')));
