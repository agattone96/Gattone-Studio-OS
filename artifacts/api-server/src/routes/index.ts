import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import brandsRouter from "./brands";
import projectTypesRouter from "./project_types";
import projectsRouter from "./projects";
import tasksRouter from "./tasks";
import milestonesRouter from "./milestones";
import notesRouter from "./notes";
import linksRouter from "./links";
import filesRouter from "./files";
import tagsRouter from "./tags";
import logsRouter from "./logs";
import permissionsRouter from "./permissions";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);

router.use(requireAuth);

router.use(brandsRouter);
router.use(projectTypesRouter);
router.use(projectsRouter);
router.use(tasksRouter);
router.use(milestonesRouter);
router.use(notesRouter);
router.use(linksRouter);
router.use(filesRouter);
router.use(tagsRouter);
router.use(logsRouter);
router.use(permissionsRouter);

export default router;
