import { readFileSync } from "node:fs";

const filePath = process.argv[2];

if (!filePath) {
  throw new Error("noooooo");
}

const lines = readFileSync(filePath, "utf-8").split(/\r?\n/);

const occurrences = lines
  .map((val) => Number(val))
  .reduce((acc, value) => {
    if (!acc.has(value)) {
      acc.set(value, 1);
      return acc;
    }

    acc.set(value, acc.get(value)! + 1);

    return acc;
  }, new Map<number, number>());

const occurrencesArray = [...occurrences];

occurrencesArray.sort((a, b) => b[1] - a[1]);

console.log("gizmos ID: ", occurrencesArray[0]![0]);
console.log("contraptions ID: ", occurrencesArray[1]![0]);
console.log("apparatuses ID: ", occurrencesArray[2]![0]);
console.log("thingamabobs ID: ", occurrencesArray.at(-1)![0]);
console.log("thingamajigs ID:", occurrencesArray.at(-2)![0]);
console.log("screws ID:", occurrencesArray.at(-3)![0]);

console.log(
  "solution 1: ",
  occurrencesArray[0]![0] * occurrencesArray[1]![0] * occurrencesArray[2]![0],
);

console.log(
  "solution 2: ",
  occurrencesArray.at(-1)![0] *
    occurrencesArray.at(-2)![0] *
    occurrencesArray.at(-3)![0],
);
