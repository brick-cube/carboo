import { z } from "zod";

const baseList = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(160).optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
};

export const adminBookingsQuery = z.object({
  ...baseList,
  status: z.enum(["PENDING_PAYMENT", "CONFIRMED", "CANCELLED", "EXPIRED", "PAYMENT_FAILED", "PARTIALLY_REFUNDED", "REFUNDED"]).optional(),
  type: z.enum(["GUEST", "ACCOUNT"]).optional(),
});

export const adminPaymentsQuery = z.object({
  ...baseList,
  status: z.enum(["CREATED", "CHECKOUT_PENDING", "SUCCEEDED", "FAILED", "CANCELLED", "REFUND_PENDING", "PARTIALLY_REFUNDED", "REFUNDED"]).optional(),
});

export const adminCustomersQuery = z.object({
  ...baseList,
  type: z.enum(["ACCOUNT", "GUEST"]).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "BLOCKED"]).optional(),
});

export const cancellationDecisionSchema = z.object({
  bookingId: z.string().uuid(),
  decision: z.enum(["APPROVED", "REJECTED"]),
});
