import type { Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../../common/utils/async-handler.js";
import { AppError } from "../../common/errors/app-error.js";
import { getPublicRoutes, getPublicTripDetails, searchPublicTrips } from "./public-trips.service.js";

const searchSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  from: z.string().trim().min(1).max(150),
  to: z.string().trim().min(1).max(150),
  passengers: z.coerce.number().int().min(1).max(8).default(1),
});

export const publicRoutesController = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: await getPublicRoutes() });
});

export const publicTripSearchController = asyncHandler(async (req: Request, res: Response) => {
  const query = searchSchema.parse(req.query);
  res.json({ success: true, data: await searchPublicTrips(query) });
});

export const publicTripDetailsController = asyncHandler(async (req: Request, res: Response) => {
  const rawId = req.params.id;
  let id = typeof rawId === "string" ? rawId : "";
  // Express decodes the path once. Accept a second encoded layer from older
  // clients that encoded template IDs before Axios encoded the URL again.
  if (id.includes("%")) {
    try {
      id = decodeURIComponent(id);
    } catch {
      // Keep the raw value so the request resolves to the normal not-found response.
    }
  }
  const trip = await getPublicTripDetails(id);
  if (!trip) throw new AppError("TRIP_NOT_FOUND", "Trip not found or no longer available", 404);
  res.json({ success: true, data: trip });
});
