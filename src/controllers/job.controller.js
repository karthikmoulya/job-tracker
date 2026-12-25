import * as service from "../services/job.service.js";

const DEV_USER_ID = "job-tracker-dev";

export async function listJobs(req, res, next) {
  const { status, limit, cursor, q } = req.query;
  try {
    res.json(await service.listJobs({ status, limit, cursor, q }));
  } catch (error) {
    next(error);
  }
}

export async function getOne(req, res) {
  const { id } = req.params;
  res.json(await service.getJob(id));
}

export async function create(req, res) {
  res.status(201).json(await service.createJob(req.body));
}

export async function updateStatus(req, res) {
  const { id } = req.params;
  res.json(await service.updateStatus(id, req.body));
}

export async function remove(req, res) {
  const { id } = req.params;
  await service.deleteJob(id);
  res.status(204).end();
}

export async function startUpload(req, res) {
  const result = await service.startResumeUpload(
    DEV_USER_ID,
    req.params.id,
    req.body,
  );
  res.json(result);
}

export async function confirmResumeUpload(req, res) {
  const result = await service.confirmResumeUpload(DEV_USER_ID, req.params.id);
  res.json(result);
}
