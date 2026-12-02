import type { RequestHandler } from "express";
import { verifyToken } from "../lib/jwt";
import { UnauthorizedError } from "../utils/errors";

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return next(new UnauthorizedError("Authentication required"));
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    return next(new UnauthorizedError("Authentication required"));
  }

  try {
    req.user = verifyToken(token);
    return next();
  } catch {
    return next(new UnauthorizedError("Invalid or expired token"));
  }
};
