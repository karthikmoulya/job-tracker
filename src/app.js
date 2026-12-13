import express from "express";
import cors from "cors";
import { logger } from "./middlewares/logger.js";
import jobRouter from "./routes/job.route.js";
import { AppError } from "./errors/AppError.js";
import { errorHandler } from "./errors/errorHandler.js";

const app = express();

app.use(express.json());

app.use(logger);

app.use(cors({ origin: "http://localhost:5173" }));

app.use("/jobs", jobRouter);

app.use((req, res, next) => {
  next(new AppError(`Route ${req.method} ${req.originalUrl} not found`, 404));
});

app.use(errorHandler);

export default app;
