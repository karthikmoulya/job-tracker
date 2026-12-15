import app from "./app.js";
import { pool } from "./db.js";

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
let shuttingDown = false;
function shutdown(reason, err, exitcode) {
  console.error(`💥 ${reason}:`, err);

  if (shuttingDown) return;
  shuttingDown = true;

  // stop accepting new requests, let in-flight ones finish
  server.close(async () => {
    await pool.end().catch(() => {});
    process.exit(exitcode);
  });

  // if graceful shutdown hangs, force it
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("unhandledRejection", (reason) =>
  shutdown("Unhandled rejection", reason, 1),
);
process.on("uncaughtException", (err) =>
  shutdown("Uncaught exception", err, 1),
);

// normal stop signals (Ctrl+C locally, `docker stop` / ECS in production)
process.on("SIGTERM", () => shutdown("SIGTERM", "stop requested", 0));
process.on("SIGINT", () => shutdown("SIGINT", "stop requested", 0));
