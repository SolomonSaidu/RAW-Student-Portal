import { Router } from "express";
import { env } from "../../config/env";
import { rateLimit } from "../../middleware/rate-limit";
import { validate } from "../../middleware/validate";
import { adminLogin, login, register } from "./auth.controller";
import { adminLoginSchema, studentLoginSchema, studentRegisterSchema } from "./auth.schema";

const router = Router();

const isTest = env.NODE_ENV === "test";

const registerLimiter = rateLimit({
  windowMs: 60_000,
  max: isTest ? 10_000 : 20,
  message: "Too many registration attempts, please try again later",
});

const loginLimiter = rateLimit({
  windowMs: 60_000,
  max: isTest ? 10_000 : 10,
  message: "Too many login attempts, please try again later",
});

router.post("/students/register", registerLimiter, validate(studentRegisterSchema), register);
router.post("/students/login", loginLimiter, validate(studentLoginSchema), login);
router.post("/admin/login", loginLimiter, validate(adminLoginSchema), adminLogin);

export default router;
