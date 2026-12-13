import * as service from "../services/job.service.js";

export async function listJobs(req, res, next) {
  const { status } = req.query;
  try {
    res.json(await service.listJobs(status));
  } catch (error) {
    next(error);
  }
}

export function getOne(req, res) {
  const { id } = req.params;
  res.json(service.getJob(id));
}

export function create(req, res) {
  res.status(201).json(service.createJob(req.body));
}

export function updateStatus(req, res) {
  const { id } = req.params;
  res.json(service.updateStatus(id, req.body));
}

export function remove(req, res) {
  const { id } = req.params;
  service.deleteJob(id);
  res.status(204).end();
}
