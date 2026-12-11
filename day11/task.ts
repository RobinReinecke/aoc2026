import { readFileSync } from 'node:fs';

const filePath = process.argv[2];

if (!filePath) {
  throw new Error('wrong');
}

const lines = readFileSync(filePath, 'utf-8').split(/\r?\n/);

type Instruction = {
  operation: 'add' | 'sub';
  value: bigint;
  condition?: { compare: '<' | '>'; value: bigint };
};

function parseLine(line: string): Instruction {
  const add = line.match(/^acc = acc \+ (-?\d+)/);
  const sub = line.match(/^acc = (-?\d+) - acc/);
  const condition = line.match(/ if acc ([<>]) (-?\d+)$/);

  const base: Instruction = add
    ? { operation: 'add', value: BigInt(add[1]!) }
    : { operation: 'sub', value: BigInt(sub![1]!) };

  return condition
    ? {
        ...base,
        condition: {
          compare: condition[1] as '<' | '>',
          value: BigInt(condition[2]!),
        },
      }
    : base;
}

function executeCondition(acc: bigint, instruction: Instruction): bigint {
  if (instruction.condition) {
    const matches =
      instruction.condition.compare == '<'
        ? acc < instruction.condition.value
        : acc > instruction.condition.value;

    if (!matches) return acc;
  }

  return instruction.operation == 'add'
    ? acc + instruction.value
    : instruction.value - acc;
}

const instructions = lines.map(parseLine);

console.log(
  'Task 1: ',
  instructions.reduce(executeCondition, 2026n).toString(),
);

type Range = { from: bigint; to: bigint }; // both ends included

const max = (a: bigint, b: bigint) => (a > b ? a : b);
const min = (a: bigint, b: bigint) => (a < b ? a : b);

// The part of `range` where the condition is true, or null if there is none
const keepWhereConditionTrue = (
  range: Range,
  instruction: Instruction,
): Range | null => {
  if (!instruction.condition) return range; // no condition: always true

  const limit = instruction.condition.value;
  const result =
    instruction.condition.compare === '<'
      ? { from: range.from, to: min(range.to, limit - 1n) }
      : { from: max(range.from, limit + 1n), to: range.to };

  return result.from <= result.to ? result : null;
};

// The part of `range` where the condition is false, or null if there is none
const keepWhereConditionFalse = (
  range: Range,
  instruction: Instruction,
): Range | null => {
  if (!instruction.condition) return null; // no condition: never skipped

  const limit = instruction.condition.value;
  const result =
    instruction.condition.compare === '<'
      ? { from: max(range.from, limit), to: range.to } // not "< limit" means ">= limit"
      : { from: range.from, to: min(range.to, limit) }; // not "> limit" means "<= limit"

  return result.from <= result.to ? result : null;
};

// Undo the arithmetic
const undoOperation = (range: Range, instruction: Instruction): Range =>
  instruction.operation === 'add'
    ? { from: range.from - instruction.value, to: range.to - instruction.value }
    : {
        from: instruction.value - range.to,
        to: instruction.value - range.from,
      };

// Join ranges that overlap or touch, so the list stays short
const mergeRanges = (ranges: Range[]): Range[] => {
  const sorted = [...ranges].sort((a, b) =>
    a.from < b.from ? -1 : a.from > b.from ? 1 : 0,
  );

  const merged: Range[] = [];
  for (const range of sorted) {
    const previous = merged[merged.length - 1];
    if (previous && range.from <= previous.to + 1n) {
      previous.to = max(previous.to, range.to);
    } else {
      merged.push({ ...range });
    }
  }

  return merged;
};

// The idea here is that we calculate all values that would result in a value in `rangesAfter`
const valuesBefore = (
  instruction: Instruction,
  rangesAfter: Range[],
): Range[] => {
  const rangesBefore: Range[] = [];

  for (const range of rangesAfter) {
    // Case 1: instruction was skipped, value unchanged
    const skipped = keepWhereConditionFalse(range, instruction);
    if (skipped) rangesBefore.push(skipped);

    // Case 2: instruction ran, so undo it and check the condition held
    const ran = keepWhereConditionTrue(
      undoOperation(range, instruction),
      instruction,
    );
    if (ran) rangesBefore.push(ran);
  }

  return mergeRanges(rangesBefore);
};

// We start with our goal value of 2026 and work backwards through all instructions.
// We use set theory here and calculate preimages of the goal value through the instructions
let possibleValues: Range[] = [{ from: 2026n, to: 2026n }];
for (const instruction of [...instructions].reverse()) {
  possibleValues = valuesBefore(instruction, possibleValues);
}

const count = possibleValues.reduce(
  (sum, range) => sum + (range.to - range.from + 1n),
  0n,
);

console.log('Part 2: ', count.toString());
