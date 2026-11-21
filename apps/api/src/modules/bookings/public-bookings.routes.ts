import { Router } from "express";
import { optionalAuthenticate } from "../../common/middleware/optional-authenticate.js";
import { checkoutStatusController, createCheckoutController, createSeatHoldController, materializeTripController } from "./public-bookings.controller.js";

const router = Router();
router.post("/trips/materialize", materializeTripController);
router.post("/bookings/hold", optionalAuthenticate, createSeatHoldController);
router.post("/bookings/:bookingId/checkout", createCheckoutController);
router.get("/payments/status", checkoutStatusController);
export default router;
