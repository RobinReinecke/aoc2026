import { readFileSync } from "node:fs";

const filePath = process.argv[2];

if (!filePath) {
  throw new Error("still noooooo");
}

const originalInstructions = readFileSync(filePath, "utf-8");
const waypoints = "roygbv";
const sortOrder = "rvbgyo";

const sortedInstructions = originalInstructions
  .split("")
  .sort((a, b) => sortOrder.indexOf(a) - sortOrder.indexOf(b))
  .join("");

function calculateTravelDistance(instructions: string): number {
  let position = 0; // initially at `r`
  let travelDistance = 0;
  let travelDistanceSum = 0;
  for (let i = 0; i < instructions.length; i++) {
    const target = instructions.at(i);

    if (waypoints.at(position) == target) {
      // max distance
      travelDistanceSum += 6;
      continue;
    }

    while (waypoints.at(position) != target) {
      position++;
      if (position == waypoints.length) {
        position = 0;
      }
      travelDistance++;
    }

    travelDistanceSum += travelDistance;
    travelDistance = 0;
  }
  return travelDistanceSum;
}

console.log(
  "The robot has traveled an initial total distance of ",
  calculateTravelDistance(originalInstructions),
);

console.log(
  "After optimization it is a total distance of ",
  calculateTravelDistance(sortedInstructions),
);
