import { readFileSync } from 'node:fs';

const filePath = process.argv[2];

if (!filePath) {
  throw new Error('hell no');
}

const instructions = readFileSync(filePath, 'utf-8').split(' ');

function executeInstruction(instruction: string, currentValue: number): number {
  let result: number = -1;
  const simpleNumber = instruction.match(/\[(\d)\]/)?.[1];
  if (simpleNumber) {
    if (currentValue == 0) return Number(simpleNumber);
    result = Number(`${currentValue}${simpleNumber}`);
  }

  const multiplier = instruction.match(/\[\*(\d)\]/)?.[1];
  if (multiplier) {
    result = currentValue * Number(multiplier);
  }

  const divider = instruction.match(/\[\/(\d)\]/)?.[1];
  if (divider) {
    result = Math.floor(currentValue / Number(divider));
  }

  const replacingChars = instruction.match(/\[(\d)->(\d)\]/);

  if (replacingChars?.length == 3) {
    result = Number(
      currentValue
        .toString()
        .replaceAll(replacingChars[1]!, replacingChars[2]!),
    );
  }

  if (instruction == '[oct]') {
    result = Number(currentValue.toString(8));
  }
  if (instruction == '[bksp]') {
    if (currentValue < 10) return 0;
    result = Math.floor(currentValue / 10);
  }

  if (result < 10000) return result;
  return currentValue;
}

// basically a BFS over all reachable numbers
function reachable(maxPresses = Infinity): Set<number> {
  const result = new Set<number>([0]);
  let frontier = [0];
  for (let depth = 0; depth < maxPresses && frontier.length; depth++) {
    const next: number[] = [];
    for (const value of frontier) {
      for (const instruction of instructions) {
        const v = executeInstruction(instruction, value);
        if (!result.has(v)) {
          result.add(v);
          next.push(v);
        }
      }
    }
    frontier = next;
  }
  return result;
}

console.log(
  'Task 1: ',
  [...reachable(3)].reduce((acc, val) => (acc += val), 0),
);

console.log(
  'Task 2: ',
  [...reachable()].reduce((acc, val) => (acc += val), 0),
);
