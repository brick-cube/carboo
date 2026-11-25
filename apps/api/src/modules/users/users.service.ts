
import {
  UserRole,
  UserStatus,
} from "../../generated/prisma/client.js";

import { prisma } from "../../config/database.js";
import { AppError } from "../../common/errors/app-error.js";
import {
  hashPassword,
  verifyPassword,
} from "../../common/utils/password.js";
import { trySendCancellationEmail } from "../bookings/booking-emails.service.js";

import type {
  updateProfileSchema,
  changePasswordSchema,
} from "./users.validation.js";

import type { z } from "zod";

type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: safeUserSelect,
  });

  if (!user) {
    throw new AppError("USER_NOT_FOUND", "User not found", 404);
  }

  return user;
}

export async function listMyBookings(userId: string) {
  return prisma.booking.findMany({
    where: { userId }, orderBy: { createdAt: "desc" },
    include: { trip: { include: { route: { select: { name: true } }, vehicle: { select: { name: true, vehicleType: true } } } }, seats: { orderBy: { seatNumber: "asc" } }, cancellation: true },
  });
}

export async function getMyBooking(userId: string, bookingCode: string) {
  const booking = await prisma.booking.findFirst({
    where: { userId, bookingCode: bookingCode.toUpperCase() },
    include: { trip: { include: { route: { select: { name: true } }, vehicle: { select: { name: true, vehicleType: true } } } }, seats: { orderBy: { seatNumber: "asc" } }, cancellation: true },
  });
  if (!booking) throw new AppError("BOOKING_NOT_FOUND", "Booking not found", 404);
  return booking;
}

export async function requestBookingCancellation(userId: string, bookingId: string, reason?: string) {
  const booking = await prisma.booking.findFirst({ where: { id: bookingId, userId }, include: { cancellation: true } });
  if (!booking) throw new AppError("BOOKING_NOT_FOUND", "Booking not found", 404);
  if (booking.status !== "CONFIRMED") throw new AppError("BOOKING_NOT_CANCELLABLE", "Only confirmed bookings can be cancelled", 409);
  if (booking.cancellation) throw new AppError("CANCELLATION_ALREADY_REQUESTED", "A cancellation request already exists", 409);
  const cancellation = await prisma.cancellation.create({ data: { bookingId, reason: reason?.trim() || null } });
  await trySendCancellationEmail(bookingId);
  return cancellation;
}

export async function updateProfile(
  userId: string,
  input: UpdateProfileInput
) {
  const data = {
    ...(input.name !== undefined
      ? { name: input.name }
      : {}),

    ...(input.phone !== undefined
      ? { phone: input.phone }
      : {}),
  };

  return prisma.user.update({
    where: { id: userId },
    data,
    select: safeUserSelect,
  });
}

export async function changePassword(
  userId: string,
  input: ChangePasswordInput
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      passwordHash: true,
    },
  });

  if (!user?.passwordHash) {
    throw new AppError("USER_NOT_FOUND", "User not found", 404);
  }

  const valid = await verifyPassword(
    user.passwordHash,
    input.currentPassword
  );

  if (!valid) {
    throw new AppError(
      "INVALID_CURRENT_PASSWORD",
      "Current password is incorrect",
      400
    );
  }

  const newPasswordHash = await hashPassword(input.newPassword);
  const now = new Date();

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    }),
    prisma.authSession.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
      },
    }),
  ]);
}

export async function listUsers(page: number, limit: number) {
  const skip = (page - 1) * limit;

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: safeUserSelect,
    }),
    prisma.user.count(),
  ]);

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getUserById(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: safeUserSelect,
  });

  if (!user) {
    throw new AppError("USER_NOT_FOUND", "User not found", 404);
  }

  return user;
}

export async function updateUserStatus(
  adminId: string,
  targetUserId: string,
  status: UserStatus
) {
  if (adminId === targetUserId) {
    throw new AppError(
      "CANNOT_CHANGE_OWN_STATUS",
      "You cannot change your own account status",
      400
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      role: true,
    },
  });

  if (!target) {
    throw new AppError("USER_NOT_FOUND", "User not found", 404);
  }

  // The current role model has no SUPER_ADMIN role.
  // Ordinary admins cannot disable or modify other admin accounts.
  if (target.role === UserRole.ADMIN) {
    throw new AppError(
      "ADMIN_ACCOUNT_PROTECTED",
      "Admin accounts cannot be modified through this endpoint",
      403
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: targetUserId },
      data: { status },
      select: safeUserSelect,
    });

    if (status !== UserStatus.ACTIVE) {
      await tx.authSession.updateMany({
        where: {
          userId: targetUserId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });
    }

    return user;
  });

  return updated;
}
