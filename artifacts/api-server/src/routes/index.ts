import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import projectsRouter from "./projects";
import adminRouter from "./admin";
import quotesRouter from "./quotes";
import invoicesRouter from "./invoices";
import facturatieRouter from "./facturatie";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(projectsRouter);
router.use(adminRouter);
router.use(quotesRouter);
router.use(invoicesRouter);
router.use(facturatieRouter);

export default router;
