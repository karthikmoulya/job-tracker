import { parentPort } from "node:worker_threads";

const start = Date.now();
const end = start + 5000;
while (Date.now() < end) {}

const blockedMs = Date.now() - start;
parentPort.postMessage({ blockedMs });
