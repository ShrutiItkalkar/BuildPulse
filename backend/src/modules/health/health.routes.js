import { Router } from "express";
import { checkHealth } from "./health.controller.js";

const healthRouter = Router();

healthRouter.get("/", checkHealth);

export { healthRouter };
