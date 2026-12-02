import type { RequestHandler } from "express";
import type { AuthRole } from "../lib/jwt";
import { ForbiddenError, UnauthorizedError } from "../utils/errors";

export const authorize = (...roles: AuthRole[]): RequestHandler => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError("Authentication required"));
    }

    if (roles.length > 0 && !roles.includes(req.user.role)) {
      return next(new ForbiddenError("Insufficient permissions"));
    }

    return next();
  };
};
