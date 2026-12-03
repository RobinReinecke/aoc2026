const [day, input = 'input'] = process.argv.slice(2);

if (!day) {
  process.exit(1);
}

process.argv[2] = `day${day}/${input}.txt`;
await import(`./day${day}/task.ts`);
