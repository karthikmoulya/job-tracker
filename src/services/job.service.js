import { z } from "zod";
import crypto from "node:crypto";
import * as repo from "../repositories/job.repository.js";
import { AppError } from "../errors/AppError.js";
import { validate } from "../utils/validate.js";
import * as cache from "../cache.js";

const ALLOWED = {
  applied: ["interview", "offer", "rejected"],
  interview: ["offer", "rejected"],
  offer: [],
  rejected: [],
};

const createJobSchema = z.object({
  company: z.string().trim().min(1, "Company is required"),
  role: z.string().trim().min(1),
  status: z
    .enum(["applied", "interview", "rejected", "offer"])
    .default("applied"),
  appliedOn: z.string(),
});

const updateJobSchema = z.object({
  status: z.enum(["applied", "interview", "rejected", "offer"]),
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function listJobs(status) {
  const key = `jobs:${status ?? "all"}`;
  const cached = cache.get(key);
  if (cached) {
    return cached;
  }
  await sleep(1000);
  let results = await repo.findAll();
  if (status) {
    results = results.filter((j) => j.status === status);
  }
  cache.set(key, results, 30_000);
  return results;
}

export async function getJob(id) {
  const job = await repo.findById(id);
  if (!job) throw new AppError("Job not found", 404);
  return job;
}

export async function createJob(input) {
  cache.clearPrefix("jobs:");
  const data = await validate(createJobSchema, input);
  return await repo.create(data);
}

export async function updateStatus(id, input) {
  cache.clearPrefix("jobs:");
  const job = await getJob(id);
  const data = validate(updateJobSchema, input);
  if (!ALLOWED[job.status].includes(data.status)) {
    throw new AppError(
      `Connot move from ${job.status}  to ${data.status}`,
      409,
    );
  }
  const updated = { ...job, ...data };
  return await repo.update(id, updated);
}

export async function deleteJob(id) {
  cache.clearPrefix("jobs:");
  await getJob(id);
  await repo.remove(id);
}
