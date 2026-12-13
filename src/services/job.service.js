import { z } from "zod";
import crypto from "node:crypto";
import * as repo from "../repositories/job.repository.js";
import { AppError } from "../errors/AppError.js";
import { validate } from "../utils/validate.js";
import * as cache from "../cache.js";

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
  let results = repo.findAll();
  if (status) {
    results = results.filter((j) => j.status === status);
  }
  cache.set(key, results, 30_000);
  return results;
}

export function getJob(id) {
  const job = repo.findById(id);
  if (!job) throw new AppError("Job not found", 404);
  return job;
}

export function createJob(input) {
  cache.clearPrefix("jobs:");
  const data = validate(createJobSchema, input);
  const job = { id: crypto.randomUUID(), ...data };
  return repo.create(job);
}

export function updateStatus(id, input) {
  cache.clearPrefix("jobs:");
  const job = getJob(id);
  const data = validate(updateJobSchema, input);
  const updated = { ...job, ...data };
  return repo.update(id, updated);
}

export function deleteJob(id) {
  cache.clearPrefix("jobs:");
  getJob(id);
  repo.remove(id);
}
