import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import { getMeHandler, getStudentHandler, listStudentsHandler } from "./student.controller";
import { studentIdParamSchema } from "./student.schema";

const router = Router();

router.get("/students/me", authenticate, authorize("STUDENT"), getMeHandler);

router.get("/admin/students", authenticate, authorize("ADMIN"), listStudentsHandler);
router.get(
  "/admin/students/:id",
  authenticate,
  authorize("ADMIN"),
  validate(studentIdParamSchema, "params"),
  getStudentHandler,
);

export default router;
