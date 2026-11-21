import { Router } from "express";
import { publicRoutesController, publicTripDetailsController, publicTripSearchController } from "./public-trips.controller.js";

const router = Router();
router.get("/routes", publicRoutesController);
router.get("/trips/search", publicTripSearchController);
router.get("/trips/:id", publicTripDetailsController);

export default router;
