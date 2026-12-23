// scratch.js (delete afterwards)
import * as repo from "./src/repositories/job.repository.js";
console.log(
  (await repo.findPage({ limit: 3 })).map((j) => [j.appliedOn, j.id]),
);
process.exit(0);
