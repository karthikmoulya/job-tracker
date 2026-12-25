import { Router } from "express";
import * as controller from "../controllers/job.controller.js";
import { rateLimit } from "../middlewares/rateLimit.js";

const router = Router();

router.get("/", controller.listJobs);
router.get("/:id", controller.getOne);
router.post("/", rateLimit({ limit: 5, windowMs: 60_000 }), controller.create);
router.post("/:id/resume", controller.startUpload);
router.post("/:id/resume/confirm", controller.confirmResumeUpload);
router.patch("/:id", controller.updateStatus);
router.delete("/:id", controller.remove);

export default router;
