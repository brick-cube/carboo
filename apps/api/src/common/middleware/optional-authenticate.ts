import type { RequestHandler } from "express";
import { authenticate } from "./authenticate.js";

export const optionalAuthenticate: RequestHandler = (req, res, next) => {
  if (!req.headers.authorization?.startsWith("Bearer ")) return next();
  return authenticate(req, res, next);
};
