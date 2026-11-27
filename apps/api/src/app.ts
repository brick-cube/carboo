
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import { env } from "./config/env.js";
import { corsMiddleware } from "./config/cors.js";

import { requestLogger } from "./common/middleware/request-logger.js";
import { notFoundHandler } from "./common/middleware/not-found.js";
import { errorHandler } from "./common/errors/error-handler.js";

import cookieParser from "cookie-parser";

import healthRoutes from "./modules/health/health.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import usersRoutes from "./modules/users/users.routes.js";
import seatConfigurationsRoutes from "./modules/seat-configurations/seat-configurations.routes.js";
import vehiclesRoutes from "./modules/vehicles/vehicles.routes.js";
import routesRoutes from "./modules/routes/routes.routes.js";
import tripsRoutes from "./modules/trips/trips.routes.js";
import tripTemplatesRoutes from "./modules/trips/trip-templates.routes.js";
import publicTripsRoutes from "./modules/trips/public-trips.routes.js";
import publicBookingsRoutes from "./modules/bookings/public-bookings.routes.js";
import { stripeWebhookController } from "./modules/bookings/public-bookings.controller.js";
import cloudinaryUploadRoutes from "./modules/uploads/cloudinary.routes.js";
import baggageOptionsRoutes from "./modules/baggage-options/baggage-options.routes.js";
import adminDataRoutes from "./modules/admin-data/admin-data.routes.js";
import contactRoutes from "./modules/contact/contact.routes.js";

const app = express();

// Only trust one reverse proxy hop when explicitly configured.
// Do not enable this unless your deployment has a trusted proxy.
if (env.TRUST_PROXY) {
  app.set("trust proxy", 1);
}

app.disable("x-powered-by");

app.use(corsMiddleware);

// Request logging
app.use(requestLogger);

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      imgSrc: ["'self'", "data:", "https://res.cloudinary.com"],
      connectSrc: ["'self'", "https://api.cloudinary.com"],
    },
  },
}));

// CORS

// General API rate limit
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,

  message: {
    success: false,
    error: {
      code: "TOO_MANY_REQUESTS",
      message: "Too many requests. Please try again later.",
    },
  },
});

app.use(cookieParser());


app.use(env.API_PREFIX, globalLimiter);

app.post(`${env.API_PREFIX}/public/payments/stripe-webhook`, express.raw({ type: "application/json" }), stripeWebhookController);

// Request body parsing
app.use(
    express.json({
        limit: "1mb",
        strict: true,
    })
);

app.use(
    express.urlencoded({
        extended: false,
        limit: "1mb",
    })
);

// Health routes
app.use(env.API_PREFIX, healthRoutes);

// Authentication routes
app.use(`${env.API_PREFIX}/auth`, authRoutes);

// User routes
app.use(`${env.API_PREFIX}/users`, usersRoutes);
app.use(env.API_PREFIX, adminDataRoutes);

// Seat configurations routes
app.use(`${env.API_PREFIX}/seat-configurations`, seatConfigurationsRoutes);

// Vehicles routes
app.use(`${env.API_PREFIX}/vehicles`, vehiclesRoutes);
app.use(`${env.API_PREFIX}/baggage-options`, baggageOptionsRoutes);

// Signed Cloudinary uploads are restricted to administrators.
app.use(`${env.API_PREFIX}/uploads/cloudinary`, cloudinaryUploadRoutes);

// Routes routes
app.use(`${env.API_PREFIX}/routes`, routesRoutes);

// Trips routes
app.use(`${env.API_PREFIX}/trips`, tripsRoutes);

// Trip templates routes
app.use(`${env.API_PREFIX}/trip-templates`, tripTemplatesRoutes);

// Public customer discovery endpoints; booking actions remain separate.
app.use(`${env.API_PREFIX}/public`, publicTripsRoutes);
app.use(`${env.API_PREFIX}/public`, publicBookingsRoutes);
app.use(`${env.API_PREFIX}/public`, contactRoutes);

// 404 handler
app.use(notFoundHandler);

// Central error handler - must be last
app.use(errorHandler);

console.log(env.PORT)

export default app;
