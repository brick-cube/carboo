import type { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/async-handler.js";
import { adminBookingsQuery, adminCustomersQuery, adminPaymentsQuery } from "./admin-data.validation.js";
import { getAdminAnalytics, getAdminSettings, listAdminBookings, listAdminCustomers, listAdminPayments } from "./admin-data.service.js";
import { z } from "zod";
import { sendTestEmail } from "../../common/utils/email.js";

export const bookingsController = asyncHandler(async (req: Request, res: Response) => {
  const result = await listAdminBookings(adminBookingsQuery.parse(req.query));
  res.json({ success: true, data: result.items, pagination: result.pagination });
});
export const paymentsController = asyncHandler(async (req: Request, res: Response) => {
  const result = await listAdminPayments(adminPaymentsQuery.parse(req.query));
  res.json({ success: true, data: result.items, pagination: result.pagination });
});
export const customersController = asyncHandler(async (req: Request, res: Response) => {
  const result = await listAdminCustomers(adminCustomersQuery.parse(req.query));
  res.json({ success: true, data: result.items, pagination: result.pagination });
});
export const analyticsController = asyncHandler(async (req: Request, res: Response) => {
  const query = adminBookingsQuery.pick({ from: true, to: true }).parse(req.query);
  res.json({ success: true, data: await getAdminAnalytics({
  ...(query.from !== undefined ? { from: query.from } : {}),
  ...(query.to !== undefined ? { to: query.to } : {}),
  }) });
});
export const settingsController = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: getAdminSettings() });
});
export const emailTestController = asyncHandler(async (req: Request, res: Response) => {
  const { email } = z.object({ email: z.string().trim().email().max(255) }).parse(req.body);
  await sendTestEmail(email);
  res.json({ success: true, data: { sent: true } });
});

