import { Router } from "express";
import * as controller from "../controllers/job.controller.js";

const router = Router();

router.get("/", controller.listJobs);
router.get("/:id", controller.getOne);
router.post("/", controller.create);
router.post("/:id/resume", controller.startUpload);
router.patch("/:id", controller.updateStatus);
router.delete("/:id", controller.remove);

export default router;
