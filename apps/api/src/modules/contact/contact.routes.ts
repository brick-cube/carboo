import { Router } from "express";
import rateLimit from "express-rate-limit";
import { contactController } from "./contact.controller.js";

const router = Router();
const contactRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "CONTACT_RATE_LIMIT",
      message: "Too many messages. Please try again later.",
    },
  },
});

router.post("/contact", contactRateLimit, contactController);

export default router;
