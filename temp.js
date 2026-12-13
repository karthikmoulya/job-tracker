const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// console.log("before");
// sleep(2000).then(() => console.log("after 2 seconds"));

// sleep(1000)
//   .then(() => {
//     console.log("start");
//     return 10;
//   })
//   .then((x) => {
//     console.log(x);
//     return sleep(1000);
//   })
//   .then((x) => {
//     console.log("after waiting");
//     throw new Error("something broke");
//   })
//   .then((x) => console.log("skipped"))
//   .catch((err) => console.log("Caught:", err.message));

// start -> 10 -> after waiting -> "Caught: Something broke"

// async function run() {
//   try {
//     await sleep(1000);
//     console.log("start");
//     const x = 10;
//     console.log(x);
//     await sleep(1000);
//     console.log("after waiting");
//     throw new Error("something broke");
//     console.log("skipped");
//   } catch (err) {
//     console.log("Caught:", err.message);
//   }
// }

// await run();

// async function sequential() {
//   console.time("seq");
//   const a = await sleep(1000).then(() => "A"); // waits 1 s
//   const b = await sleep(1000).then(() => "B"); // THEN waits another 1 s
//   const c = await sleep(1000).then(() => "C"); // THEN another 1 s
//   console.log(a, b, c);
//   console.timeEnd("seq"); // ≈ 3000 ms
// }

// async function parallel() {
//   console.time("par");
//   const [a, b, c] = await Promise.all([
//     sleep(1000).then(() => "A"), // all 3 START right now
//     sleep(1000).then(() => "B"),
//     sleep(1000).then(() => "C"),
//   ]);
//   console.log(a, b, c);
//   console.timeEnd("par"); // ≈ 1000 ms
// }

// sequential();
// parallel();

// const ok = (ms, v) => sleep(ms).then(() => v);
// const fail = (ms, msg) =>
//   sleep(ms).then(() => {
//     throw new Error(msg);
//   });
// const tasks = () => [ok(300, "A"), fail(100, "B failed"), ok(200, "C")];
// // console.log(await Promise.all(tasks()));
// console.log(await Promise.allSettled(tasks()));
// // console.log(await Promise.race(tasks()));
// console.log(await Promise.any(tasks()));

async function bad() {
  try {
    await fail(100, "boom"); // ❌ no await: the promise rejects LATER, outside the try
  } catch (e) {
    console.log("never runs");
  }
}
// → "UnhandledPromiseRejection: boom" (in Node this can crash the process)
// await bad();

// [1, 2, 3].forEach(async (n) => {
//   await sleep(100);
//   console.log(n);
// });
// console.log("done"); // prints "done" FIRST: forEach ignores the promises

// for (const n of [1, 2, 3]) {
//   await sleep(100);
//   console.log(n);
// }
// console.log("done");

// await Promise.all(
//   [1, 2, 3].map(async (n) => {
//     await sleep(100);
//     console.log(n);
//   }),
// );
// console.log("done");

const ok = async (ms, data) => {
  await sleep(ms);
  return data;
};

function withTimeOut(promise, ms) {
  const timer = new Promise((_, reject) =>
    setTimeout(() => reject(new Error("Timed Out")), ms),
  );
  return Promise.race([promise, timer]);
}

try {
  console.log(await withTimeOut(ok(100, "fast"), 500)); // "fast"
  console.log(await withTimeOut(ok(1000, "slow"), 500)); // should throw
} catch (e) {
  console.log("Error:", e.message); // "Error: Timed out"
}

// async function mapLimit(items, limit, asyncFn) {
//   const results = Array.from(items.length);
//   let next = 0;

//   async function worker() {
//     while (next < items.length) {
//       const i = next++;
//       results[i] = await asyncFn(items[i]);
//     }
//   }

//   const workers = Array.from({ length: Math.min(limit, items.length) }, worker);
//   await Promise.all(workers);
//   return results;
// }

async function mapLimit(items, limit, asyncFn) {
  const results = Array.from(items.length);
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await asyncFn(items[i]);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, worker);
  await Promise.all(workers);
  return results;
}

const results = await mapLimit([1, 2, 3, 4, 5], 2, async (n) => {
  console.log("start", n);
  await sleep(500);
  console.log("end", n);
  return n * 10;
});
console.log(results); // [10, 20, 30, 40, 50]
