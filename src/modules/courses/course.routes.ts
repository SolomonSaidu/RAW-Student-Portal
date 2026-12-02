import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import {
  createCourseHandler,
  listAdminCoursesHandler,
  listPublicCoursesHandler,
  updateCourseHandler,
  updateCourseStatusHandler,
} from "./course.controller";
import {
  courseIdParamSchema,
  createCourseSchema,
  updateCourseSchema,
  updateCourseStatusSchema,
} from "./course.schema";

const router = Router();

router.get("/courses", listPublicCoursesHandler);

router.post(
  "/admin/courses",
  authenticate,
  authorize("ADMIN"),
  validate(createCourseSchema),
  createCourseHandler,
);

router.get("/admin/courses", authenticate, authorize("ADMIN"), listAdminCoursesHandler);

router.patch(
  "/admin/courses/:id/status",
  authenticate,
  authorize("ADMIN"),
  validate(courseIdParamSchema, "params"),
  validate(updateCourseStatusSchema),
  updateCourseStatusHandler,
);

router.patch(
  "/admin/courses/:id",
  authenticate,
  authorize("ADMIN"),
  validate(courseIdParamSchema, "params"),
  validate(updateCourseSchema),
  updateCourseHandler,
);

export default router;
