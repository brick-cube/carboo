import { Router } from "express";
import { publicRoutesController, publicTripDetailsController, publicTripSearchController } from "./public-trips.controller.js";
import { getBaggageOptionsController } from "../baggage-options/baggage-options.controller.js";

const router = Router();
router.get("/routes", publicRoutesController);
router.get("/baggage-options", getBaggageOptionsController);
router.get("/trips/search", publicTripSearchController);
router.get("/trips/:id", publicTripDetailsController);

export default router;
