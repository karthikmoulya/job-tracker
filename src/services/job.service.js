import { z } from "zod";
import { randomUUID } from "node:crypto";
import * as repo from "../repositories/job.repository.js";
import { AppError } from "../errors/AppError.js";
import { validate } from "../utils/validate.js";
import * as cache from "../cache.js";
import {
  copyResume,
  createResumeUpload,
  deleteResume,
  headResume,
  readFirstBytes,
} from "../storage/s3.js";

const STATUSES = ["applied", "interview", "rejected", "offer", "withdrawn"];
const MAX_RESUME_BYTES = 5 * 1024 * 1024;

// withdrawn can happen from offer not from rejection becuse user can decide weather he want take the offer or withdraw it but rejection is not in users hand
const ALLOWED = {
  applied: ["interview", "offer", "rejected", "withdrawn"],
  interview: ["offer", "rejected", "withdrawn"],
  offer: ["withdrawn"],
  rejected: [],
  withdrawn: [],
};

const cursorSchema = z.object({
  appliedOn: z.iso.date(),
  id: z.uuid(),
});

const listJobSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(STATUSES).optional(),
  cursor: z.string().optional(),
  q: z.string().trim().max(100).optional(),
});

const createJobSchema = z.object({
  company: z.string().trim().min(1, "Company is required"),
  role: z.string().trim().min(1),
  status: z.enum(STATUSES).default("applied"),
  appliedOn: z.string(),
});

const updateJobSchema = z.object({
  status: z.enum(STATUSES),
});

const resumeUploadSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(1, "File name is required")
    .max(255, "File name is too big")
    .refine((name) => name.toLowerCase().endsWith(".pdf"), "File must be .pdf"),
  size: z
    .number()
    .int("Size must be a whole number of bytes")
    .positive("File is empty")
    .max(MAX_RESUME_BYTES, "Resume must be 5 MB or smaller"),
  contentType: z.literal("application/pdf", {
    message: "Only PDF files are allowed",
  }),
});

const encodeCursor = (row) =>
  Buffer.from(
    JSON.stringify({ appliedOn: row.appliedOn, id: row.id }),
  ).toString("base64url");

const decodeCursor = (cursor) => {
  if (!cursor) return null;
  try {
    const json = JSON.parse(Buffer.from(cursor, "base64Url").toString("utf-8"));
    return cursorSchema.parse(json);
  } catch (error) {
    throw new AppError("Invalid Cursor", 400);
  }
};

export async function listJobs({ status, limit, cursor, q }) {
  const data = validate(listJobSchema, { status, limit, cursor, q });
  const cursorData = decodeCursor(data.cursor);
  const key = `jobs:${data.status ?? "all"}:${data.limit}:${data.cursor ?? "start"}:${data.q ?? ""}`;
  const cached = cache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  const results = await repo.findPage({
    status: data.status,
    limit: data.limit,
    cursor: cursorData,
    q: data.q,
  });
  const hasMore = results.length > data.limit;
  const items = hasMore ? results.slice(0, data.limit) : results;
  const nextCursor = hasMore ? encodeCursor(items.at(-1)) : null;

  cache.set(key, { items, nextCursor }, 30_000);
  return { items, nextCursor };
}

export async function getJob(id) {
  const job = await repo.findById(id);
  if (!job) throw new AppError("Job not found", 404);
  return job;
}

export async function createJob(input) {
  const data = validate(createJobSchema, input);
  const created = await repo.create(data);
  cache.clearPrefix("jobs:");
  return created;
}

export async function updateStatus(id, input) {
  const job = await getJob(id);
  const data = validate(updateJobSchema, input);
  if (!ALLOWED[job.status].includes(data.status)) {
    throw new AppError(`Cannot move from ${job.status} to ${data.status}`, 409);
  }
  const updated = await repo.update(id, data, job.status);
  if (updated === undefined) {
    throw new AppError(
      "Job was modified by another request, refresh and retry",
      409,
    );
  }
  cache.clearPrefix("jobs:");
  return updated;
}

export async function deleteJob(id) {
  const deleted = await repo.remove(id);
  if (!deleted) throw new AppError("Job not found", 404);
  cache.clearPrefix("jobs:");
}

export async function startResumeUpload(userId, id, input) {
  validate(resumeUploadSchema, input);
  const job = await repo.findById(id);
  if (!job) throw new AppError("Job not found", 404);

  const pendingResumeKey = `pending/resumes/${userId}/${id}/${randomUUID()}.pdf`;

  const updated = await repo.setPendingResumeKey(id, pendingResumeKey);

  if (!updated) throw new AppError("Job not found", 404);

  const upload = await createResumeUpload(pendingResumeKey, MAX_RESUME_BYTES);

  return { ...upload, key: pendingResumeKey };
}

export async function confirmResumeUpload(userId, id) {
  const job = await repo.findById(id);
  if (!job) {
    throw new AppError("Job not found", 404);
  }
  const pendingResumeKey = job.pendingResumeKey;
  if (!pendingResumeKey) {
    throw new AppError("No upload in progress", 409);
  }
  const head = await headResume(pendingResumeKey);
  if (!head) {
    throw new AppError("Upload not found, retry the upload", 409);
  }
  if (head.size > MAX_RESUME_BYTES || head.contentType !== "application/pdf") {
    await deleteResume(pendingResumeKey);
    throw new AppError("Resume must be a PDF under 5 MB", 400);
  }
  const firstBytes = await readFirstBytes(pendingResumeKey, 4);
  if (firstBytes !== "%PDF") {
    await deleteResume(pendingResumeKey);
    throw new AppError("Not a PDF", 400);
  }
  const finalKey = `resumes/${userId}/${id}/${randomUUID()}.pdf`;
  await copyResume(pendingResumeKey, finalKey);
  await deleteResume(pendingResumeKey);
  const result = await repo.saveResume(
    id,
    finalKey,
    head.size,
    pendingResumeKey,
  );
  if (!result.updated) {
    await deleteResume(finalKey); // clean up the copy we just made
    throw new AppError("A newer upload started, retry", 409);
  }
  if (result.oldKey) {
    try {
      await deleteResume(result.oldKey);
    } catch (error) {
      console.error("Failed to delete old resume", result.oldKey, error);
    }
  }
  return { resumeKey: finalKey, size: head.size };
}
