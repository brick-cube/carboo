import { Router } from "express";
import { authenticate } from "../../common/middleware/authenticate.js";
import { authorize } from "../../common/middleware/authorize.js";
import { UserRole } from "../../generated/prisma/client.js";
import { getBaggageOptionsController, saveBaggageOptionsController } from "./baggage-options.controller.js";

const router = Router();
router.use(authenticate, authorize(UserRole.ADMIN));
router.get("/", getBaggageOptionsController);
router.put("/", saveBaggageOptionsController);
export default router;
