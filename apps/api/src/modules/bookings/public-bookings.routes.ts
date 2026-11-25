import { Router } from "express";
import { optionalAuthenticate } from "../../common/middleware/optional-authenticate.js";
import { checkoutStatusController, createCheckoutController, createSeatHoldController, guestCancellationController, materializeTripController, publicBookingManageController } from "./public-bookings.controller.js";

const router = Router();
router.post("/trips/materialize", materializeTripController);
router.post("/bookings/hold", optionalAuthenticate, createSeatHoldController);
router.post("/bookings/:bookingId/checkout", createCheckoutController);
router.get("/payments/status", checkoutStatusController);
router.get("/bookings/:bookingCode", publicBookingManageController);
router.post("/bookings/:bookingCode/cancellation", guestCancellationController);
export default router;
