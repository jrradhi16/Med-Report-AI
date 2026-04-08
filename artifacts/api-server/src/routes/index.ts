import { Router, type IRouter } from "express";
import healthRouter from "./health";
import patientsRouter from "./patients";
import studiesRouter from "./studies";
import reportsRouter from "./reports";
import labResultsRouter from "./lab_results";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use(patientsRouter);
router.use(studiesRouter);
router.use(reportsRouter);
router.use(labResultsRouter);
router.use(analyticsRouter);

export default router;
