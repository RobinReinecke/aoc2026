import { readFileSync } from 'node:fs';

const filePath = process.argv[2];

if (!filePath) {
  throw new Error('upsidupsi');
}

const lines = readFileSync(filePath, 'utf-8').split(/\r?\n/);

// Generating a string with length 10^14 is impractical :D
function generatePassword(seed: string, start: number, length: number) {
  let base = seed;

  let n = 1;
  while (base.length < start + length) {
    const nextLetters = base.substring(n - 1, n + n - 1);
    base += nextLetters.split('').reverse().join('');
    n++;
  }

  return base.substring(start - 1, start - 1 + length);
}

function lookupPassword(seed: string, start: number, length: number) {
  // Length after N steps: `seed.length + ( 1 + 2 + ... + N)`. Thanks Gauß!
  const stepLength = (n: number) => seed.length + (n * (n + 1)) / 2;

  function charAt(targetPosition: number) {
    // So the idea here:
    // 1. `targetPosition > seed.length` is written in the smallest step where `stepLength(n) >= targetPosition`
    // We need to find where these positions originate from in the initial seed.
    // 2. The offset for a specific position is: `offset = targetPosition - stepLength(n-1) - 1` (0..n-1)
    // 3. The chars in that step n come from positions: `2*n - 1, 2*n - 2, ...., n` (due to reverse order)
    // That means the position in step n comes from: position = 2 * n - 1 - offset
    // 4. Because with a high n, this will be above seed.length. Unfold this until position <= seed.length.
    // 5. Take the position from the seed.
    let position = targetPosition;
    while (position > seed.length) {
      // get the step n where position is reached
      // Use the quadratic formula on the equation `stepLength(n) >= position` derived from the stepLength function
      let n = Math.ceil((-1 + Math.sqrt(1 + 8 * (position - seed.length))) / 2);
      const offset = position - stepLength(n - 1) - 1;
      position = 2 * n - 1 - offset;
    }
    return seed[position - 1];
  }

  let result = '';
  for (let i = 0; i < length; i++) {
    result += charAt(start + i);
  }
  return result;
}

const seed = lines[0]!.split(' ')[1]!;
const start = Number(lines[1]!.split(':')[1]!);
const length = Number(lines[2]!.split(':')[1]!);

console.log('Task 1: ', generatePassword(seed, start, length));
console.log('Task 2: ', lookupPassword(seed, start + 100000000000000, length));
