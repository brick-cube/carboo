import type { Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../../common/utils/async-handler.js";
import { sendContactMessage } from "./contact.service.js";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  topic: z.enum(["Booking support", "Routes and service", "Website feedback", "Other"]),
  message: z.string().trim().min(10).max(5000),
  website: z.string().max(200).optional(),
});

export const contactController = asyncHandler(async (req: Request, res: Response) => {
  const input = contactSchema.parse(req.body);
  if (input.website) {
    return res.status(200).json({ success: true, message: "Your message has been sent." });
  }
  await sendContactMessage(input);
  return res.status(200).json({ success: true, message: "Your message has been sent." });
});
