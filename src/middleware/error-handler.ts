import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { Prisma } from "../generated/prisma/client.js";
import { logger } from "../lib/logger";
import { AppError } from "../utils/errors";

interface ErrorBody {
  status: "error";
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

function mapPrismaError(error: Prisma.PrismaClientKnownRequestError): {
  status: number;
  code: string;
  message: string;
} {
  switch (error.code) {
    case "P2002":
      return { status: 409, code: "CONFLICT", message: "Resource already exists" };
    case "P2003":
      return { status: 400, code: "INVALID_REFERENCE", message: "Invalid reference provided" };
    case "P2025":
      return { status: 404, code: "NOT_FOUND", message: "Resource not found" };
    default:
      return { status: 500, code: "DATABASE_ERROR", message: "Internal server error" };
  }
}

function isBodyParserError(error: unknown): error is { type?: string } {
  return typeof error === "object" && error !== null && "type" in error;
}

export const notFoundHandler: RequestHandler = (req, res) => {
  const body: ErrorBody = {
    status: "error",
    error: {
      code: "NOT_FOUND",
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  };
  res.status(404).json(body);
};

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  let status = 500;
  let code = "INTERNAL_ERROR";
  let message = "Internal server error";
  let details: unknown;

  if (error instanceof ZodError) {
    status = 400;
    code = "VALIDATION_ERROR";
    message = "Validation failed";
    details = error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
  } else if (error instanceof AppError) {
    status = error.statusCode;
    code = error.code;
    message = error.message;
    details = error.details;
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    ({ status, code, message } = mapPrismaError(error));
  } else if (isBodyParserError(error)) {
    if (error.type === "entity.parse.failed") {
      status = 400;
      code = "INVALID_JSON";
      message = "Malformed JSON in request body";
    } else if (error.type === "entity.too.large") {
      status = 413;
      code = "PAYLOAD_TOO_LARGE";
      message = "Request body too large";
    }
  }

  if (status >= 500) {
    logger.error(
      { err: error, method: req.method, url: req.originalUrl },
      "Unhandled request error",
    );
  } else {
    logger.warn({ code, method: req.method, url: req.originalUrl }, message);
  }

  const body: ErrorBody = { status: "error", error: { code, message } };
  if (details !== undefined) {
    body.error.details = details;
  }

  res.status(status).json(body);
};
