import type { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/async-handler.js";
import { listActiveBaggageOptions, saveBaggageOptions } from "./baggage-options.service.js";
import { saveBaggageOptionsSchema } from "./baggage-options.validation.js";

export const getBaggageOptionsController = asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: { options: await listActiveBaggageOptions() } });
});

export const saveBaggageOptionsController = asyncHandler(async (req: Request, res: Response) => {
    const input = saveBaggageOptionsSchema.parse(req.body);
    res.json({ success: true, data: { options: await saveBaggageOptions(input) } });
});
