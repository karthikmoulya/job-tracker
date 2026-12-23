import express from "express";
import cors from "cors";
import { logger } from "./middlewares/logger.js";
import jobRouter from "./routes/job.route.js";
import { AppError } from "./errors/AppError.js";
import { errorHandler } from "./errors/errorHandler.js";
import { pool } from "./db.js";
import { runWorker } from "./workers/worker.js";

const app = express();

app.use(express.json());

app.disable("x-powered-by");

app.use(logger);

app.use(cors({ origin: "http://localhost:5173" }));

app.get("/health/db", async (req, res) => {
  try {
    await pool.query("SELECT 1 AS ok");
    res.json({ status: "ok", db: "up" });
  } catch (error) {
    console.error("DB health check failed:", error.message);
    res.status(503).json({ status: "error", db: "down" });
  }
});

if (process.env.NODE_ENV !== "production") {
  app.get("/block", (req, res) => {
    const start = Date.now();
    while (Date.now() - start < 5000) {}
    res.json({ blockedMs: Date.now() - start });
  });

  app.get("/block-worker", async (req, res, next) => {
    try {
      const result = await runWorker("./heavy.js");
      res.json({ done: true, ...result });
    } catch (error) {
      next(error);
    }
  });
}

app.use("/jobs", jobRouter);

app.use((req, res, next) => {
  next(new AppError(`Route ${req.method} ${req.originalUrl} not found`, 404));
});

app.use(errorHandler);

export default app;
