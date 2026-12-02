import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import {
  listMyCoursesHandler,
  registerCoursesHandler,
  unregisterCourseHandler,
} from "./registration.controller";
import { registerCoursesSchema, registrationCourseParamSchema } from "./registration.schema";

const router = Router();

router.get("/students/me/courses", authenticate, authorize("STUDENT"), listMyCoursesHandler);

router.post(
  "/students/me/courses",
  authenticate,
  authorize("STUDENT"),
  validate(registerCoursesSchema),
  registerCoursesHandler,
);

router.delete(
  "/students/me/courses/:courseId",
  authenticate,
  authorize("STUDENT"),
  validate(registrationCourseParamSchema, "params"),
  unregisterCourseHandler,
);

export default router;
