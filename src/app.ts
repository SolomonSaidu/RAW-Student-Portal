import express from "express";
import type { Request, RequestHandler, Response } from "express";
import helmet from "helmet";
import cors from "cors";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { logger } from "./lib/logger";
import prisma from "./lib/prisma";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { rateLimit } from "./middleware/rate-limit";
import authRoutes from "./modules/auth/auth.routes";
import studentRoutes from "./modules/students/student.routes";
import courseRoutes from "./modules/courses/course.routes";
import registrationRoutes from "./modules/registrations/registration.routes";

const API_PREFIX = "/api/v1";

const healthHandler: RequestHandler = (_req: Request, res: Response) => {
  res.status(200).json({ status: "ok", uptime: process.uptime() });
};

const readinessHandler: RequestHandler = async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: "ok", database: "up" });
  } catch {
    res.status(503).json({ status: "error", database: "down" });
  }
};

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin:
        env.CORS_ORIGIN === "*"
          ? "*"
          : env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
    }),
  );
  app.use(express.json({ limit: "16kb" }));

  if (env.NODE_ENV !== "test") {
    app.use(pinoHttp({ logger }));
  }

  app.use(rateLimit({ windowMs: 60_000, max: env.NODE_ENV === "test" ? 100_000 : 300 }));

  app.get(`${API_PREFIX}/health`, healthHandler);
  app.get(`${API_PREFIX}/ready`, readinessHandler);

  app.use(API_PREFIX, authRoutes);
  app.use(API_PREFIX, studentRoutes);
  app.use(API_PREFIX, courseRoutes);
  app.use(API_PREFIX, registrationRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
