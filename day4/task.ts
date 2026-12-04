import { readFileSync } from 'node:fs';

const filePath = process.argv[2];

if (!filePath) {
  throw new Error('oh boy');
}

const fileContent = readFileSync(filePath, 'utf-8');
const lines = fileContent.split(/\r?\n/);

function probeInstructionLength(
  line: string,
  instructionLength: number,
): boolean {
  for (let i = 0; i < line.length - instructionLength; i++) {
    // l is the current instruction length we probe
    for (
      let j = i + instructionLength;
      j < line.length;
      j += instructionLength
    ) {
      if (line[i] != '?' && line[j] != '?' && line[i] != line[j]) {
        return false;
      }
    }
  }
  return true;
}

function calculateMinimumInstructionCount(line: string): number {
  for (let l = 1; l < line.length; l++) {
    if (probeInstructionLength(line, l)) return l;
  }

  // There is no repeatable sequence
  return line.length;
}

const sumOfInstructions = lines.reduce(
  (acc, line) => (acc += calculateMinimumInstructionCount(line)),
  0,
);

console.log('Task 1: ', sumOfInstructions);

const fullBarcode = fileContent.replace(/(\r?\n)/gm, '');

console.log('Task 2: ', calculateMinimumInstructionCount(fullBarcode));
