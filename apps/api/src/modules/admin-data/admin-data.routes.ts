import { Router } from "express";
import { UserRole } from "../../generated/prisma/client.js";
import { authenticate } from "../../common/middleware/authenticate.js";
import { authorize } from "../../common/middleware/authorize.js";
import { analyticsController, bookingsController, cancellationDecisionController, customersController, emailTestController, paymentsController, settingsController } from "./admin-data.controller.js";

const router = Router();
router.get("/bookings", authenticate, authorize(UserRole.ADMIN), bookingsController);
router.get("/customers", authenticate, authorize(UserRole.ADMIN), customersController);
router.get("/payments", authenticate, authorize(UserRole.ADMIN), paymentsController);
router.get("/analytics", authenticate, authorize(UserRole.ADMIN), analyticsController);
router.get("/settings", authenticate, authorize(UserRole.ADMIN), settingsController);
router.post("/settings/email/test", authenticate, authorize(UserRole.ADMIN), emailTestController);
router.patch("/bookings/:bookingId/cancellation", authenticate, authorize(UserRole.ADMIN), cancellationDecisionController);
export default router;
